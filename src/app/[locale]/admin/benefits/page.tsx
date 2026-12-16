import AdminLink from "@/src/components/admin/AdminLink";
import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import PointsStackSwitch from "@/src/components/admin/PointsStackSwitch";
import { requireAdmin } from "@/src/lib/admin/auth";
import { egp } from "@/src/lib/admin/money";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { getAdminBenefitSettings } from "@/src/services/admin/benefits";
import { getCreditTotals } from "@/src/services/admin/credits";
import { listDiscounts } from "@/src/services/admin/discounts";
import { listOffers } from "@/src/services/admin/offers";
import { listPromotions } from "@/src/services/admin/promotions";
import { getRewardTotals } from "@/src/services/admin/rewards";

/**
 * Benefits → Overview: everything that can lower what a customer pays, on one
 * page — what is running, what it has cost, and which ones can be used
 * together. (prompts/admin-people-and-benefits.md, Stage 6, mockup D.)
 *
 * ## The combining table states the rules exactly as checkout runs them
 *
 * Read from `place_order()` / `resolve_offer()` / `offer_units_for_cart()`
 * (0060, 0061) on 2026-12-16, not from memory:
 *
 *  - sale price + bundle — always: the bundle values a bottle at its sale price;
 *  - sale price + code — `promotions."stacksWithCodes"`, set on each sale;
 *  - bundle + code / bundle + credit — `offers."stacksWith*"`, set on each bundle;
 *  - points + anything — the four `"BenefitSetting"."pointsStackWith*"` switches,
 *    editable here;
 *  - credit + code — never (the 0027 rule);
 *  - sale price + credit — always: no rule refuses it, and the credit pays the
 *    sale price.
 *
 * Changing the per-sale and per-bundle switches stays on those pages; this
 * page counts them and links there. Nothing here moves money.
 */

export const dynamic = "force-dynamic";

function running(row: { isActive: boolean; startsAt: string | null; endsAt: string | null }): boolean {
  const now = Date.now();
  if (!row.isActive) return false;
  if (row.startsAt && new Date(row.startsAt).getTime() > now) return false;
  if (row.endsAt && new Date(row.endsAt).getTime() <= now) return false;
  return true;
}

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

function Card({
  title,
  value,
  detail,
  live,
  href,
  action,
}: {
  title: string;
  value: string;
  detail: string;
  live: boolean | null;
  href: string;
  action: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-ground-border bg-ivory/2 p-4 sm:p-5">
      <p className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">{title}</p>
      <p className="font-heading text-[18px] leading-snug tracking-[0.03em] text-ground-accent">{value}</p>
      <p className="text-[12px] leading-relaxed text-ground-muted">{detail}</p>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-ground-border pt-3">
        {live === null ? (
          <span />
        ) : (
          <span className={`${CHIP} ${live ? "border-success/40 text-success" : "border-ground-border text-ground-muted"}`}>
            {live ? "Running" : "Off"}
          </span>
        )}
        <AdminLink href={href} className="text-[12px] text-ground-accent">
          {action} →
        </AdminLink>
      </div>
    </div>
  );
}

export default async function BenefitsOverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const path = (to: string) => localizePath(activeLocale, to);

  const [benefits, discounts, promotions, offers, points, credits] = await Promise.all([
    getAdminBenefitSettings(),
    listDiscounts(),
    listPromotions(),
    listOffers(),
    getRewardTotals(),
    getCreditTotals(),
  ]);

  const welcome = discounts.find((discount) => discount.isWelcome) ?? null;
  const liveCodes = discounts.filter((discount) => running(discount) && discount.remainingUses !== 0);
  const publicLive = liveCodes.filter((discount) => !discount.requiresGrant).length;
  const privateLive = liveCodes.filter((discount) => discount.requiresGrant).length;
  const givenAway = discounts.reduce((sum, discount) => sum + discount.discountedInCents, 0);
  const codeRevenue = discounts.reduce((sum, discount) => sum + discount.revenueInCents, 0);

  const liveSales = promotions.filter(running);
  const liveBundles = offers.filter(running);
  const salesWithCodes = liveSales.filter((promotion) => promotion.stacksWithCodes).length;
  const bundlesWithCodes = liveBundles.filter((offer) => offer.stacksWithCodes).length;
  const bundlesWithCredit = liveBundles.filter((offer) => offer.stacksWithCredit).length;

  const welcomeValue =
    benefits.signupBenefit === "WELCOME_DISCOUNT"
      ? welcome
        ? `${welcome.code} · ${welcome.kind === "PERCENTAGE" ? `${welcome.value}%` : egp(welcome.value)} off`
        : "A code, none chosen"
      : benefits.signupBenefit === "REWARD_POINTS"
        ? `${benefits.signupPoints} points`
        : "Nothing";

  const perItem = (count: number, total: number, noun: string) =>
    total === 0
      ? `No ${noun} running`
      : count === 0
        ? `No — none of the ${total} running ${noun} allow it`
        : count === total
          ? `Yes — all ${total} running ${noun} allow it`
          : `${count} of ${total} running ${noun} allow it`;

  const pairs: {
    a: string;
    b: string;
    answer: React.ReactNode;
    where: React.ReactNode;
  }[] = [
    {
      a: "Sale price",
      b: "Bundle",
      answer: <span className="text-success">Always</span>,
      where: "The bundle counts each bottle at its sale price.",
    },
    {
      a: "Sale price",
      b: "Code",
      answer: perItem(salesWithCodes, liveSales.length, "sales"),
      where: <AdminLink href={path("/admin/promotions")} className="text-ground-accent">Set on each sale</AdminLink>,
    },
    {
      a: "Sale price",
      b: "Points",
      answer: <PointsStackSwitch pair="promotions" allowed={benefits.pointsStackWithPromotions} label="Points on a sale-priced bottle" />,
      where: "This switch",
    },
    {
      a: "Sale price",
      b: "Discovery credit",
      answer: <span className="text-success">Always</span>,
      where: "The credit pays the sale price.",
    },
    {
      a: "Bundle",
      b: "Code",
      answer: perItem(bundlesWithCodes, liveBundles.length, "bundles"),
      where: <AdminLink href={path("/admin/offers")} className="text-ground-accent">Set on each bundle</AdminLink>,
    },
    {
      a: "Bundle",
      b: "Points",
      answer: <PointsStackSwitch pair="offers" allowed={benefits.pointsStackWithOffers} label="Points with a bundle" />,
      where: "This switch",
    },
    {
      a: "Bundle",
      b: "Discovery credit",
      answer: perItem(bundlesWithCredit, liveBundles.length, "bundles"),
      where: <AdminLink href={path("/admin/offers")} className="text-ground-accent">Set on each bundle</AdminLink>,
    },
    {
      a: "Code",
      b: "Points",
      answer: <PointsStackSwitch pair="codes" allowed={benefits.pointsStackWithCodes} label="Points with a code" />,
      where: "This switch",
    },
    {
      a: "Code",
      b: "Discovery credit",
      answer: <span className="text-ground-muted">Never</span>,
      where: "A house rule: a credit is a gift in itself.",
    },
    {
      a: "Points",
      b: "Discovery credit",
      answer: <PointsStackSwitch pair="credit" allowed={benefits.pointsStackWithCredit} label="Points with a Discovery credit" />,
      where: "This switch",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Benefits"
        description="Everything that can lower what a customer pays: what is running now, what it has cost, and which ones can be used together at checkout."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Card
          title="Welcome gift"
          value={welcomeValue}
          detail="Given once to each new subscriber or account, and promised by the popup."
          live={benefits.signupBenefit !== "NONE"}
          href={path("/admin/benefits/welcome")}
          action="Edit"
        />
        <Card
          title="Sale prices"
          value={liveSales.length > 0 ? liveSales.map((promotion) => promotion.name).join(", ") : "None running"}
          detail={
            liveSales.length > 0
              ? `Repricing ${liveSales.reduce((sum, promotion) => sum + promotion.productCount, 0)} bottles right now.`
              : "A lower price on the card, chosen by the house."
          }
          live={liveSales.length > 0}
          href={path("/admin/promotions")}
          action="Manage"
        />
        <Card
          title="Bundles"
          value={liveBundles.length > 0 ? liveBundles.map((offer) => offer.name).join(", ") : "None running"}
          detail={`Buy X, get Y, applied in the bag automatically. ${offers.length} set up in all.`}
          live={liveBundles.length > 0}
          href={path("/admin/offers")}
          action="Manage"
        />
        <Card
          title="Codes"
          value={`${publicLive} public · ${privateLive} private`}
          detail={`${egp(givenAway)} given away on ${egp(codeRevenue)} of orders, all time.`}
          live={liveCodes.length > 0}
          href={path("/admin/discounts")}
          action="Manage"
        />
        <Card
          title="Points"
          value={benefits.rewardsEnabled ? `${points.holders} holders` : "Off"}
          detail={
            benefits.rewardsEnabled
              ? `${points.outstandingPoints.toLocaleString("en-US")} points owed to customers.`
              : `Would earn ${benefits.earnPoints} points per ${egp(benefits.earnSpendInCents)}; ${benefits.redeemPoints} points = ${egp(benefits.redeemValueInCents)}.`
          }
          live={benefits.rewardsEnabled}
          href={path("/admin/rewards")}
          action={benefits.rewardsEnabled ? "Manage" : "Set up"}
        />
        <Card
          title="Discovery credits"
          value={benefits.discoveryCreditEnabled ? `${credits.availableCount} ready to use` : "Off"}
          detail={`${credits.issuedCount} issued · ${credits.pendingDeliveryCount} waiting for their set to be delivered.`}
          live={benefits.discoveryCreditEnabled}
          href={path("/admin/credits")}
          action={benefits.discoveryCreditEnabled ? "Manage" : "Set up"}
        />
      </div>

      <section className="mt-10">
        <h2 className="font-heading text-[17px] font-normal text-ground">Can a customer use these together?</h2>
        <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-ground-muted">
          Checkout allows one benefit per order unless a pair is allowed below. An automatic benefit (a bundle) quietly
          steps aside; one the customer chose (a code, points) is refused with a message saying which one is in the way.
          The Points switches can be changed right here.
        </p>

        <div className="mt-4 overflow-x-auto rounded-lg border border-ground-border bg-stone/40">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b border-ground-border text-start">
                <th className="px-4 py-3 text-start font-heading text-[10px] font-normal uppercase tracking-[0.2em] text-ground-muted">Together</th>
                <th className="px-4 py-3 text-start font-heading text-[10px] font-normal uppercase tracking-[0.2em] text-ground-muted">Allowed?</th>
                <th className="px-4 py-3 text-start font-heading text-[10px] font-normal uppercase tracking-[0.2em] text-ground-muted">Where it is decided</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((pair) => (
                <tr key={`${pair.a}-${pair.b}`} className="border-b border-ground-border last:border-b-0">
                  <td className="px-4 py-3 text-ground">
                    {pair.a} <span className="text-ground-subtle">+</span> {pair.b}
                  </td>
                  <td className="px-4 py-3">{pair.answer}</td>
                  <td className="px-4 py-3 text-[12px] text-ground-muted">{pair.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
