import WelcomeGiftForm from "@/src/components/admin/WelcomeGiftForm";
import { AdminNotice } from "@/src/components/admin/fields";
import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { egp } from "@/src/lib/admin/money";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import { getAdminBenefitSettings } from "@/src/services/admin/benefits";
import { listDiscounts } from "@/src/services/admin/discounts";
import { getAdminMarketingSettings } from "@/src/services/admin/marketing";

/**
 * Benefits → Welcome gift.
 *
 * (prompts/admin-people-and-benefits.md, Stage 5, mockup E.) What a new
 * subscriber or account receives, the popup that promises it, and how the gift
 * has done — on one page. The figures are counted from the grants and the
 * redemption ledger of the welcome code, never stored.
 *
 * A **public** code whose name contains "WELCOME" is flagged: it undercuts a
 * private welcome gift, because anybody can type it (this is why WELCOME15 was
 * retired on 2026-12-15).
 */

export const dynamic = "force-dynamic";

function Figure({ term, value, note }: { term: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-ground-border bg-ivory/2 p-4">
      <p className="font-heading text-[9px] uppercase tracking-[0.2em] text-ground-muted">{term}</p>
      <p className="mt-2 font-heading text-[20px] tracking-[0.04em] text-ground-accent tabular-nums">{value}</p>
      {note ? <p className="mt-1 text-[11px] text-ground-muted">{note}</p> : null}
    </div>
  );
}

export default async function WelcomeGiftPage() {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [benefits, marketing, discounts] = await Promise.all([
    getAdminBenefitSettings(),
    getAdminMarketingSettings(),
    listDiscounts(),
  ]);

  const welcome = discounts.find((discount) => discount.isWelcome) ?? null;
  const worth = (discount: { kind: string; value: number }) =>
    discount.kind === "PERCENTAGE" ? `${discount.value}% off` : `${egp(discount.value)} off`;

  const codes = discounts
    .filter((discount) => discount.requiresGrant && discount.isActive)
    .map((discount) => ({ code: discount.code, worth: worth(discount) }));

  const lookalikes = discounts.filter(
    (discount) => !discount.requiresGrant && discount.isActive && /WELCOME/i.test(discount.code),
  );

  // How the gift has done: given (grants), used (grants with a use).
  let given = 0;
  let used = 0;
  const supabase = getSupabaseAdmin();
  if (supabase && welcome) {
    const [{ count: all }, { count: spent }] = await Promise.all([
      supabase.from("discount_grants").select("id", { count: "exact", head: true }).eq("discountId", welcome.id),
      supabase.from("discount_grants").select("id", { count: "exact", head: true }).eq("discountId", welcome.id).not("usedAt", "is", null),
    ]);
    given = all ?? 0;
    used = spent ?? 0;
  }

  const summary =
    benefits.signupBenefit === "WELCOME_DISCOUNT"
      ? welcome
        ? `${welcome.code} · ${worth(welcome)} a first order`
        : "A code — none chosen"
      : benefits.signupBenefit === "REWARD_POINTS"
        ? `${benefits.signupPoints} points`
        : "Nothing";

  return (
    <>
      <AdminPageHeader
        title="Welcome gift"
        description="What a new subscriber or a new account receives, and the popup that promises it. One save updates the popup, the welcome letter and sign-up together."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Figure term="Gift now" value={summary} />
        <Figure term="Popup" value={marketing?.offerPopupEnabled ? "Showing" : "Off"} />
        <Figure term="Given" value={String(given)} note={welcome ? `${welcome.code} so far` : undefined} />
        <Figure term="Used" value={String(used)} note={welcome ? `${welcome.timesUsed} order${welcome.timesUsed === 1 ? "" : "s"} · ${egp(welcome.revenueInCents)}` : undefined} />
      </div>

      {lookalikes.length > 0 ? (
        <div className="mb-6">
          <AdminNotice tone="error">
            {lookalikes.map((discount) => discount.code).join(", ")} {lookalikes.length === 1 ? "is a public code" : "are public codes"} with
            &ldquo;welcome&rdquo; in the name. Anyone can type {lookalikes.length === 1 ? "it" : "them"}, which undercuts the private
            welcome gift. Switch {lookalikes.length === 1 ? "it" : "them"} off under Benefits → Codes unless that is intended.
          </AdminNotice>
        </div>
      ) : null}

      {marketing === null ? (
        <AdminNotice tone="error">
          The popup settings could not be read. Run <code>npm run db:migrate</code> and reload.
        </AdminNotice>
      ) : (
        <WelcomeGiftForm
          settings={marketing}
          signupBenefit={benefits.signupBenefit}
          signupPoints={benefits.signupPoints}
          rewardsEnabled={benefits.rewardsEnabled}
          codes={codes}
          welcomeCode={welcome?.code ?? ""}
        />
      )}
    </>
  );
}
