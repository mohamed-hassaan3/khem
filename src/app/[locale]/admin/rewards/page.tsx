import AdminSearch from "@/src/components/admin/AdminSearch";
import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import PointsAdjuster from "@/src/components/admin/PointsAdjuster";
import RewardSettingsForm from "@/src/components/admin/RewardSettingsForm";
import AdminLink from "@/src/components/admin/AdminLink";
import { egp } from "@/src/lib/admin/money";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { getAdminBenefitSettings } from "@/src/services/admin/benefits";
import {
  REWARD_CUSTOMERS_PER_PAGE,
  getRewardTotals,
  listRewardCustomers,
} from "@/src/services/admin/rewards";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * Marketing → Rewards.
 *
 * The whole programme on one screen: what it pays, what it costs, who holds a
 * balance, and the one lever the desk has over an individual account.
 *
 * ## Why the balances are here and not under Customers
 *
 * They are on both. A customer's own screen shows their points beside their
 * orders and their credits, which is what support needs when somebody writes in.
 * This list answers the other question — "what is the programme actually doing"
 * — which is a marketing question and belongs beside the rates that produced it.
 *
 * `force-dynamic`, like every other admin screen: an editor who has just saved a
 * rate must see the rate they saved, and a balance adjusted a moment ago must
 * not be served from a cache saying otherwise.
 */
export const dynamic = "force-dynamic";

export default async function AdminRewardsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";

  const search = (query.q ?? "").trim();
  const page = Math.max(1, Number(query.page ?? "1") || 1);
  const offset = (page - 1) * REWARD_CUSTOMERS_PER_PAGE;

  const [settings, totals, customers] = await Promise.all([
    getAdminBenefitSettings(),
    getRewardTotals(),
    listRewardCustomers({ search, offset }),
  ]);


  const backPercent =
    settings.earnSpendInCents > 0 && settings.redeemPoints > 0
      ? Math.round(((settings.earnPoints / settings.earnSpendInCents) * (settings.redeemValueInCents / settings.redeemPoints)) * 1000) / 10
      : null;
  const stacking = [
    settings.pointsStackWithCodes ? "a code" : null,
    settings.pointsStackWithPromotions ? "a sale price" : null,
    settings.pointsStackWithOffers ? "a bundle" : null,
    settings.pointsStackWithCredit ? "a Discovery credit" : null,
  ].filter((item): item is string => item !== null);

  return (
    <>
      <AdminPageHeader
        title="Points"
        description="KHEM Points — what a pound earns, what a point is worth, and who holds a balance. Nothing here is a price: switching the programme off keeps every balance intact."
      />

      {/*
        People first, rules second (prompts/admin-people-and-benefits.md,
        Stage 6): the programme in one sentence, then what it owes and who holds
        a balance — the daily questions — and the full rules form behind
        "Edit rules". The rules open by themselves while the programme is off,
        because then setting it up is the job.
      */}
      <section className="rounded-lg border border-ground-border bg-stone/50 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">The programme in one sentence</h2>
          <span
            className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] ${
              settings.rewardsEnabled ? "border-success/40 text-success" : "border-ground-border text-ground-muted"
            }`}
          >
            {settings.rewardsEnabled ? "Running" : "Off"}
          </span>
        </div>
        <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-ground">
          Spend <strong className="font-medium">{egp(settings.earnSpendInCents)}</strong> → earn{" "}
          <strong className="font-medium">{settings.earnPoints} points</strong>.{" "}
          <strong className="font-medium">{settings.redeemPoints} points</strong> ={" "}
          <strong className="font-medium">{egp(settings.redeemValueInCents)}</strong> off
          {backPercent !== null ? ` (about ${backPercent}% back)` : ""}.{" "}
          {settings.pointsExpiryMonths ? `Points expire after ${settings.pointsExpiryMonths} months.` : "Points never expire."}{" "}
          {stacking.length === 0
            ? "They can’t be used together with any other benefit."
            : `They can be used together with ${stacking.join(", ")}.`}
        </p>
        <p className="mt-2 text-[12px] text-ground-muted">
          Bonuses: first purchase {settings.firstPurchaseEnabled ? `${settings.firstPurchasePoints} points` : "off"} · review{" "}
          {settings.reviewEnabled ? `${settings.reviewPoints} points` : "off"}. Combining is also shown on{" "}
          <AdminLink href={localizePath(activeLocale, "/admin/benefits")} className="text-ground-accent">Benefits → Overview</AdminLink>.
        </p>
      </section>

      <section className="mt-10 space-y-5">
        <div>
          <h2 className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">
            Outstanding
          </h2>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-ground-muted">
            What the house currently owes in points, and what it has paid out.
            These are the ledger read back — no figure here is stored, so none of
            them can drift from the movements beneath them.
          </p>
        </div>

        {/*
          The Credits screen's figure grid, not a second layout: separate cards
          with their own borders, gapped rather than divided by a background
          showing through a `gap-px` seam. That earlier version painted the seam
          with `bg-ground-border` and the cards with `bg-background` — the
          storefront's dark ground — which produced a black slab in the middle of
          an ivory page and swallowed the labels on it.
        */}
        <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
          <Figure label="Holders" value={totals.holders.toLocaleString("en-US")} />
          <Figure
            label="Outstanding"
            value={totals.outstandingPoints.toLocaleString("en-US")}
            note="Owed to customers"
          />
          <Figure
            label="Earned to date"
            value={totals.lifetimeEarned.toLocaleString("en-US")}
          />
          <Figure
            label="Redeemed"
            value={totals.lifetimeRedeemed.toLocaleString("en-US")}
            note={`${totals.expiredPoints.toLocaleString("en-US")} expired`}
          />
        </div>
      </section>

      <section className="mt-12 space-y-5">
        <div>
          <h2 className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">
            Balances
          </h2>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-ground-muted">
            Search by name or address. An adjustment writes a new ledger row with
            your name and the reason on it — it never edits an existing one, so
            the history stays answerable.
          </p>
        </div>

        <AdminSearch placeholder="Name or email" label="Search customers by name or email" />

        {customers.customers.length === 0 ? (
          <p className="border border-ground-border px-5 py-6 text-[12px] text-ground-muted">
            {search
              ? "Nobody matching that holds a balance."
              : "No customer has earned points yet."}
          </p>
        ) : (
          <div className="overflow-x-auto border border-ground-border">
            <table className="w-full min-w-[46rem] border-collapse text-start">
              <thead>
                <tr className="border-b border-ground-border">
                  {["Customer", "Balance", "Earned", "Redeemed", "Expired", ""].map(
                    (heading) => (
                      <th
                        key={heading || "actions"}
                        scope="col"
                        className="px-5 py-4 text-start font-heading text-[10px] uppercase tracking-[0.16em] text-ground-muted/70"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>

              <tbody>
                {customers.customers.map((customer) => (
                  <tr
                    key={customer.clerkUserId}
                    className="border-b border-ground-border last:border-b-0"
                  >
                    <td className="px-5 py-4">
                      <span className="block text-[12px] text-ground">
                        {customer.name ?? "—"}
                      </span>
                      <span className="block text-[11px] text-ground-muted">
                        {customer.email ?? customer.clerkUserId}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-heading text-[13px] tabular-nums text-ground-accent">
                      {customer.balancePoints.toLocaleString("en-US")}
                    </td>
                    <td className="px-5 py-4 text-[12px] tabular-nums text-ground-muted">
                      {customer.lifetimeEarned.toLocaleString("en-US")}
                    </td>
                    <td className="px-5 py-4 text-[12px] tabular-nums text-ground-muted">
                      {customer.lifetimeRedeemed.toLocaleString("en-US")}
                    </td>
                    <td className="px-5 py-4 text-[12px] tabular-nums text-ground-muted">
                      {customer.expiredPoints.toLocaleString("en-US")}
                    </td>
                    <td className="px-5 py-4">
                      <PointsAdjuster
                        clerkUserId={customer.clerkUserId}
                        name={customer.name ?? customer.email ?? "this customer"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {customers.total > REWARD_CUSTOMERS_PER_PAGE ? (
          <p className="text-[11px] tracking-wide text-ground-muted">
            Showing {offset + 1}–
            {Math.min(offset + REWARD_CUSTOMERS_PER_PAGE, customers.total)} of{" "}
            {customers.total.toLocaleString("en-US")}.
          </p>
        ) : null}
      </section>

      <details open={!settings.rewardsEnabled} className="group mt-12 rounded-lg border border-ground-border bg-stone/40">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-heading text-[15px] text-ground">Edit rules</span>
            <span className="block text-[12px] text-ground-muted">
              Switching the programme on or off, earning, bonuses, spending, limits and combining. One save.
            </span>
          </span>
          <span className="text-[12px] text-ground-accent group-open:hidden">Open</span>
          <span className="hidden text-[12px] text-ground-muted group-open:inline">Close</span>
        </summary>
        <div className="border-t border-ground-border px-4 py-6 sm:px-6">
          <RewardSettingsForm settings={settings} />
        </div>
      </details>
    </>
  );
}

/**
 * One figure, in the Credits screen's card.
 *
 * Deliberately the same markup and the same tokens as `Figure` there — an
 * `ivory/2` fill on a `ground-border` frame, a muted label and a gold figure —
 * because these two screens report the same kind of thing about the two
 * instruments, and a desk moving between them should not have to re-read the
 * layout.
 */
function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="min-w-0 border border-ground-border bg-ivory/2 p-3 sm:p-6 lg:p-8">
      <p className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">
        {label}
      </p>
      <p className="mt-2 truncate font-heading text-[22px] tabular-nums tracking-[0.04em] text-ground-accent sm:mt-4 sm:text-4xl">
        {value}
      </p>
      {note ? <p className="mt-3 text-[11px] text-ground-muted">{note}</p> : null}
    </div>
  );
}
