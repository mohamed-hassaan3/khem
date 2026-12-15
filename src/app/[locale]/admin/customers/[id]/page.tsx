import { notFound } from "next/navigation";
import { Gift, Phone, UserPlus } from "lucide-react";

import AdminCopyButton from "@/src/components/admin/AdminCopyButton";
import AdminLink from "@/src/components/admin/AdminLink";
import DeliveryIssueNote from "@/src/components/admin/DeliveryIssueNote";
import PointsAdjuster from "@/src/components/admin/PointsAdjuster";
import {
  AdminBackLink,
  AdminCell,
  AdminPageHeader,
  AdminRow,
  AdminTable,
} from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { egp } from "@/src/lib/admin/money";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { SHOP_TIME_ZONE, SHOP_ZONE_LABEL } from "@/src/lib/shop-time";
import { getAdminBenefitSettings } from "@/src/services/admin/benefits";
import { getAdminCustomer } from "@/src/services/admin/customers";
import { getDeliveryIssue } from "@/src/services/admin/email-delivery";
import { listInvitations } from "@/src/services/admin/invitations";
import {
  getPerson,
  listPersonCampaigns,
  listPersonCodes,
} from "@/src/services/admin/people";
import {
  pointsLedgerForClerkUser,
  rewardBalanceForClerkUser,
} from "@/src/services/admin/rewards";
import type { CustomerAddress } from "@/src/types/customer";

/**
 * One person — everything the house knows about them, and every action the
 * Desk can take, without retyping an email.
 *
 * (prompts/admin-people-and-benefits.md, Stage 3; mockup B.)
 *
 * ## Still read-only where it must be
 *
 *  - **Name, email, phone** belong to Clerk for an account holder, and to the
 *    order for a guest. They are shown, not edited.
 *  - **Newsletter consent** is the person's own. Both records are shown — the
 *    list row and the account box — and neither can be set here.
 *  - **Orders** are moved from the order book.
 *
 * The actions are links into the screens that own them (Invitations, Phone
 * order, Give a code) and the existing points adjuster, which writes its own
 * ledger row.
 *
 * ## Ids
 *
 * A guest or account id is the directory id, read through `getAdminCustomer`
 * for orders, addresses and credits. `sub:<id>` is an address that is only on
 * the newsletter or only holds a code; it has no orders to read.
 */

export const dynamic = "force-dynamic";

type Tab = "overview" | "orders" | "perks" | "messages";
const TABS: readonly { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "orders", label: "Orders" },
  { value: "perks", label: "Perks" },
  { value: "messages", label: "Messages" },
];

function readTab(value: string | string[] | undefined): Tab {
  const raw = Array.isArray(value) ? value[0] : value;
  return TABS.find((tab) => tab.value === raw)?.value ?? "overview";
}

function label(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");
}

function stamp(iso: string | null, withTime = false): string {
  if (!iso) return "—";
  return (
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      ...(withTime ? { hour: "2-digit" as const, minute: "2-digit" as const } : {}),
      timeZone: SHOP_TIME_ZONE,
    }).format(new Date(iso)) + (withTime ? ` ${SHOP_ZONE_LABEL}` : "")
  );
}

function addressLines(address: CustomerAddress): string[] {
  return [
    address.recipient,
    address.line1,
    address.line2,
    [address.city, address.state].filter(Boolean).join(", "),
    [address.postalCode, address.country].filter(Boolean).join(" "),
  ]
    .map((line) => line?.trim())
    .filter((line): line is string => Boolean(line && line.length > 0));
}

const SOURCE: Record<string, string> = {
  HOME_FORM: "the home page form",
  POPUP: "the welcome popup",
  SIGN_UP: "sign-up",
  ADMIN: "the Desk",
};

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";
const PANEL = "rounded-lg border border-ground-border bg-stone/60 p-4 sm:p-5";
const PANEL_TITLE = "mb-3 font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted";
const ACTION =
  "inline-flex h-10 items-center gap-2 rounded-lg border border-ground-border px-3.5 text-[13px] text-ground no-underline transition-colors duration-300 hover:border-gold/40";

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-ground-border py-2.5 text-[13px] first:border-t-0">
      <dt className="shrink-0 text-ground-muted">{term}</dt>
      <dd className="min-w-0 text-end text-ground">{children}</dd>
    </div>
  );
}

function Figure({ term, value, note }: { term: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-ground-border bg-ivory/2 p-4">
      <p className="font-heading text-[9px] uppercase tracking-[0.2em] text-ground-muted">{term}</p>
      <p className="mt-2 font-heading text-[20px] tracking-[0.04em] text-ground-accent tabular-nums">{value}</p>
      {note ? <p className="mt-1 text-[11px] text-ground-muted">{note}</p> : null}
    </div>
  );
}

export default async function AdminPersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale, id: rawId }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";
  const id = decodeURIComponent(rawId);
  const tab = readTab(query.tab);

  const person = await getPerson(id);
  if (!person) notFound();

  const contactOnly = id.startsWith("sub:");
  const clerkId = person.clerkId;

  const [detail, codes, campaigns, deliveryIssue, invitationList, benefits, rewardBalance, pointsLedger] =
    await Promise.all([
      contactOnly ? Promise.resolve(null) : getAdminCustomer(id),
      listPersonCodes(person.email),
      tab === "messages" ? listPersonCampaigns(person.email) : Promise.resolve([]),
      getDeliveryIssue(person.email),
      listInvitations(),
      clerkId ? getAdminBenefitSettings() : Promise.resolve(null),
      clerkId ? rewardBalanceForClerkUser(clerkId) : Promise.resolve(null),
      clerkId && tab === "perks" ? pointsLedgerForClerkUser(clerkId, 25) : Promise.resolve([]),
    ]);

  const orders = detail?.orders ?? [];
  const addresses = detail?.addresses ?? [];
  const credits = detail?.credits ?? [];

  const email = person.email?.toLowerCase() ?? null;
  const invitation = email
    ? invitationList.invitations.find((item) => item.email.toLowerCase() === email) ?? null
    : null;
  const isInvited = !person.hasAccount && invitation?.status === "pending";

  const basePath = localizePath(activeLocale, `/admin/customers/${encodeURIComponent(id)}`);
  const ordersPath = localizePath(activeLocale, "/admin/orders");
  const creditsPath = localizePath(activeLocale, "/admin/credits");
  const codesPath = localizePath(activeLocale, "/admin/discounts");
  const invitePath = localizePath(activeLocale, "/admin/customers/invitations");

  const phoneOrderHref = `${ordersPath}/new?${new URLSearchParams({
    name: person.name ?? "",
    email: person.email ?? "",
    phone: person.phone ?? "",
  }).toString()}`;

  const liveCodes = codes.filter((code) => !code.usedAt && (!code.expiresAt || new Date(code.expiresAt) > new Date()));
  const pointsOn = Boolean(clerkId && benefits?.rewardsEnabled && rewardBalance);

  /* What happened, newest first — the History card. */
  const history = [
    ...orders.slice(0, 5).map((order) => ({ at: order.placedAt, text: `Order ${order.orderNumber} · ${egp(order.totalInCents)}${order.status === "CANCELLED" || order.status === "REFUNDED" ? ` · ${label(order.status).toLowerCase()}` : order.paymentStatus === "UNPAID" ? " · not paid yet" : ""}` })),
    ...(person.hasAccount && person.joinedAt ? [{ at: person.joinedAt, text: "Opened an account" }] : []),
    ...(person.newsletterStatus === "SUBSCRIBED" && person.newsletterAt
      ? [{ at: person.newsletterAt, text: `Joined the newsletter via ${SOURCE[person.newsletterSource ?? ""] ?? "a form"}` }]
      : []),
    ...(person.newsletterStatus === "UNSUBSCRIBED" && person.newsletterAt ? [{ at: person.newsletterAt, text: "Left the newsletter" }] : []),
    ...codes.slice(0, 5).map((code) => ({ at: code.issuedAt, text: `Given ${code.code}` })),
    ...(invitation ? [{ at: invitation.createdAt, text: `Invited to open an account (${invitation.status})` }] : []),
  ]
    .filter((item) => Boolean(item.at))
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 8);

  const title = person.name ?? person.email ?? "Unnamed";
  const accountLine = person.hasAccount
    ? `Registered · joined ${stamp(person.joinedAt)}`
    : person.orderCount > 0
      ? `Guest · first order ${stamp(person.joinedAt)}`
      : person.newsletterStatus
        ? "Newsletter reader · no account, no orders"
        : "Holds a private code · no account, no orders";

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/customers")}>All people</AdminBackLink>

      <AdminPageHeader title={title} description={accountLine} />

      <div className="-mt-2 mb-5 flex flex-wrap gap-1.5">
        {person.hasAccount ? (
          <span className={`${CHIP} border-gold/50 text-ground-accent`}>Registered</span>
        ) : isInvited ? (
          <span className={`${CHIP} border-warning/40 text-warning`}>Invited</span>
        ) : person.orderCount > 0 ? (
          <span className={`${CHIP} border-ground-border text-ground-muted`}>Guest</span>
        ) : null}
        <span className={`${CHIP} ${person.orderCount > 0 ? "border-gold/40 text-ground-accent" : "border-ground-border text-ground-muted"}`}>
          {person.orderCount > 0 ? `Customer · ${person.orderCount} ${person.orderCount === 1 ? "order" : "orders"}` : "No orders"}
        </span>
        <span className={`${CHIP} ${person.onNewsletter ? "border-success/40 text-success" : "border-ground-border text-ground-muted"}`}>
          {person.onNewsletter ? "On the newsletter" : person.newsletterStatus === "UNSUBSCRIBED" ? "Left the newsletter" : "Not on the newsletter"}
        </span>
        {liveCodes.length > 0 ? (
          <span className={`${CHIP} border-gold/40 text-ground-accent`}>
            {liveCodes.length} {liveCodes.length === 1 ? "code" : "codes"} to use
          </span>
        ) : null}
      </div>

      {/* ── Actions: each opens the screen that owns it ── */}
      <div className="mb-6 flex flex-wrap gap-2">
        {!person.hasAccount && !isInvited && person.email ? (
          <AdminLink href={`${invitePath}?email=${encodeURIComponent(person.email)}`} className={`${ACTION} text-ground-accent`}>
            <UserPlus size={14} strokeWidth={1.5} aria-hidden="true" />
            Invite to open an account
          </AdminLink>
        ) : null}
        {person.email ? (
          <AdminLink href={`${localizePath(activeLocale, "/admin/customers/give")}?person=${encodeURIComponent(person.id)}`} className={ACTION}>
            <Gift size={14} strokeWidth={1.5} aria-hidden="true" />
            Give a code
          </AdminLink>
        ) : null}
        <AdminLink href={phoneOrderHref} className={ACTION}>
          <Phone size={14} strokeWidth={1.5} aria-hidden="true" />
          Phone order
        </AdminLink>
        {person.email ? <AdminCopyButton value={person.email} label="Copy email" /> : null}
        {person.phone ? <AdminCopyButton value={person.phone} label="Copy phone" /> : null}
      </div>

      <nav aria-label="Sections" className="mb-6 flex flex-wrap gap-2">
        {TABS.map((item) => {
          const on = item.value === tab;
          const count = item.value === "orders" ? orders.length : item.value === "perks" ? liveCodes.length + credits.length : null;
          return (
            <AdminLink
              key={item.value}
              href={item.value === "overview" ? basePath : `${basePath}?tab=${item.value}`}
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={`inline-flex h-9 items-center rounded-full border px-4 text-[13px] no-underline transition-colors duration-300 ${
                on ? "border-ground bg-ground text-ground-bg" : "border-ground-border text-ground-muted hover:text-ground"
              }`}
            >
              {item.label}
              {count ? <span className="ms-1.5 opacity-70">{count}</span> : null}
            </AdminLink>
          );
        })}
      </nav>

      {/* ── Overview ─────────────────────────────── */}
      {tab === "overview" ? (
        <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Figure term="Paid" value={egp(person.paidInCents)} note="Money received" />
              <Figure
                term="Awaiting payment"
                value={egp(person.awaitingInCents)}
                note={person.awaitingInCents > 0 ? "Open, not yet paid" : "Nothing outstanding"}
              />
              <Figure term="Orders" value={String(person.orderCount)} note={person.lastOrderAt ? `Last ${stamp(person.lastOrderAt)}` : "None yet"} />
              <Figure term="Codes to use" value={String(liveCodes.length)} note={codes.length > liveCodes.length ? `${codes.length - liveCodes.length} used or expired` : undefined} />
            </div>

            <section className={PANEL}>
              <h2 className={PANEL_TITLE}>History</h2>
              {history.length === 0 ? (
                <p className="text-[13px] text-ground-muted">Nothing recorded yet.</p>
              ) : (
                <ol className="space-y-2.5">
                  {history.map((item) => (
                    <li key={`${item.at}-${item.text}`} className="grid grid-cols-[96px_1fr] gap-3 text-[13px]">
                      <span className="text-ground-subtle tabular-nums">{stamp(item.at)}</span>
                      <span className="text-ground">{item.text}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {!person.hasAccount && person.email && !isInvited ? (
              <p className="rounded-lg border border-gold/40 bg-gold/5 px-4 py-3 text-[13px] leading-relaxed text-ground">
                {person.orderCount > 0 ? "This guest" : "This person"} has no account, so they can&rsquo;t see their orders, codes or points online.{" "}
                <AdminLink href={`${invitePath}?email=${encodeURIComponent(person.email)}`} className="text-ground-accent">
                  Invite them to open one
                </AdminLink>
                ; when they accept, this page becomes their registered profile with the same history.
              </p>
            ) : null}
          </div>

          <aside className="space-y-5">
            <section className={PANEL}>
              <h2 className={PANEL_TITLE}>Contact</h2>
              <dl>
                <Row term="Email">
                  <span dir="ltr" className="break-all">{person.email ?? "Not given"}</span>
                  {deliveryIssue ? <DeliveryIssueNote issue={deliveryIssue} /> : null}
                </Row>
                <Row term="Phone"><span dir="ltr">{person.phone ?? "Not given"}</span></Row>
                <Row term="Language">{person.locale === "ar" ? "Arabic" : "English"}</Row>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-ground-subtle">
                Shown, not edited: an account&rsquo;s details belong to Clerk and the customer; a guest&rsquo;s come from their orders.
              </p>
            </section>

            <section className={PANEL}>
              <h2 className={PANEL_TITLE}>Newsletter</h2>
              <dl>
                <Row term="List">
                  {person.newsletterStatus === "SUBSCRIBED"
                    ? `Joined ${stamp(person.newsletterAt)}`
                    : person.newsletterStatus === "UNSUBSCRIBED"
                      ? `Left ${stamp(person.newsletterAt)}`
                      : "Never joined"}
                </Row>
                {person.newsletterSource ? <Row term="Joined through">{SOURCE[person.newsletterSource] ?? person.newsletterSource}</Row> : null}
                {person.hasAccount ? (
                  <Row term="Account box">
                    {person.accountOptIn ? "Ticked" : "Not ticked"}
                    {person.accountOptInAt ? <span className="block text-[11px] text-ground-subtle">{stamp(person.accountOptInAt, true)}</span> : null}
                  </Row>
                ) : null}
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-ground-subtle">
                On the newsletter if either record says yes. People join and leave themselves, so the Desk shows consent but never sets it.
              </p>
            </section>

            {addresses.length > 0 ? (
              <section className={PANEL}>
                <h2 className={PANEL_TITLE}>Saved addresses</h2>
                <div className="space-y-3">
                  {addresses.map((address) => (
                    <div key={address.id}>
                      <p className="text-[12px] text-ground-accent">
                        {address.label}
                        {address.isDefault ? <span className="ms-1.5 text-ground-subtle">· default</span> : null}
                      </p>
                      <address className="mt-1 text-[12px] not-italic leading-relaxed text-ground-muted">
                        {addressLines(address).map((line) => (
                          <span key={line} className="block">{line}</span>
                        ))}
                      </address>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      ) : null}

      {/* ── Orders ───────────────────────────────── */}
      {tab === "orders" ? (
        orders.length === 0 ? (
          <p className="rounded-lg border border-dashed border-ground-border px-5 py-10 text-center text-[13px] text-ground-muted">
            No orders yet.{" "}
            <AdminLink href={phoneOrderHref} className="text-ground-accent">Record a phone order</AdminLink> for them.
          </p>
        ) : (
          <AdminTable headers={["Order", "Placed", "Total", "Payment", "Status", { label: "Open", hidden: true }]}>
            {orders.map((order) => (
              <AdminRow key={order.id}>
                <AdminCell>
                  <span className="font-heading text-[12px] tracking-[0.08em]">{order.orderNumber}</span>
                  {order.firstOpenedAt === null ? (
                    <span className={`${CHIP} ms-2 border-gold/40 text-ground-accent`}>New</span>
                  ) : null}
                </AdminCell>
                <AdminCell muted>{stamp(order.placedAt)}</AdminCell>
                <AdminCell>{egp(order.totalInCents)}</AdminCell>
                <AdminCell>
                  <span className={order.paymentStatus === "PAID" ? "text-success" : order.paymentStatus === "FAILED" ? "text-danger" : "text-ground-muted"}>
                    {label(order.paymentStatus)}
                  </span>
                </AdminCell>
                <AdminCell muted>{label(order.status)}</AdminCell>
                <AdminCell>
                  <AdminLink href={`${ordersPath}/${order.orderNumber}`} className="text-ground-accent">Open</AdminLink>
                </AdminCell>
              </AdminRow>
            ))}
          </AdminTable>
        )
      ) : null}

      {/* ── Perks ────────────────────────────────── */}
      {tab === "perks" ? (
        <div className="space-y-6">
          <section>
            <h2 className={PANEL_TITLE}>Private codes</h2>
            {codes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-ground-border px-5 py-8 text-center text-[13px] text-ground-muted">
                No private codes yet.{" "}
                <AdminLink href={`${localizePath(activeLocale, "/admin/customers/give")}?person=${encodeURIComponent(person.id)}`} className="text-ground-accent">Give one</AdminLink>.
              </p>
            ) : (
              <AdminTable headers={["Code", "Given", "Expires", "State"]}>
                {codes.map((code) => {
                  const expired = !code.usedAt && code.expiresAt !== null && new Date(code.expiresAt) <= new Date();
                  return (
                    <AdminRow key={code.id}>
                      <AdminCell>
                        <AdminLink href={`${codesPath}/${encodeURIComponent(code.code)}`} className="font-heading text-[12px] tracking-[0.1em] text-ground-accent">
                          {code.code}
                        </AdminLink>
                      </AdminCell>
                      <AdminCell muted>{stamp(code.issuedAt)}</AdminCell>
                      <AdminCell muted>{code.expiresAt ? stamp(code.expiresAt) : "When the code ends"}</AdminCell>
                      <AdminCell>
                        {code.usedAt ? (
                          <span className="text-ground-muted">
                            Used {stamp(code.usedAt)}
                            {code.usedOrderNumber ? (
                              <AdminLink href={`${ordersPath}/${code.usedOrderNumber}`} className="ms-1.5 text-ground-accent">{code.usedOrderNumber}</AdminLink>
                            ) : null}
                          </span>
                        ) : expired ? (
                          <span className="text-ground-muted">Expired</span>
                        ) : (
                          <span className="text-success">Ready to use</span>
                        )}
                      </AdminCell>
                    </AdminRow>
                  );
                })}
              </AdminTable>
            )}
          </section>

          {pointsOn && rewardBalance && clerkId ? (
            <section className={PANEL}>
              <h2 className={PANEL_TITLE}>Points</h2>
              <dl>
                <Row term="Balance"><span className="font-heading text-[18px] text-ground-accent">{rewardBalance.balancePoints.toLocaleString("en-US")}</span></Row>
                <Row term="Earned to date">{rewardBalance.lifetimeEarned.toLocaleString("en-US")}</Row>
                <Row term="Spent">{rewardBalance.lifetimeRedeemed.toLocaleString("en-US")}</Row>
                <Row term="Expired">{rewardBalance.expiredPoints.toLocaleString("en-US")}</Row>
              </dl>
              <div className="mt-4">
                <PointsAdjuster clerkUserId={clerkId} name={person.name ?? person.email ?? "this customer"} />
              </div>
              {pointsLedger.length > 0 ? (
                <ul className="mt-4 space-y-1.5 border-t border-ground-border pt-3">
                  {pointsLedger.slice(0, 10).map((movement) => (
                    <li key={movement.id} className="flex justify-between gap-3 text-[12px]">
                      <span className="text-ground-muted">{label(movement.source)} · {stamp(movement.occurredAt)}</span>
                      <span className={movement.amount >= 0 ? "text-ground-accent" : "text-ground-muted"}>
                        {movement.amount >= 0 ? "+" : "−"}{Math.abs(movement.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : (
            <p className="text-[12px] text-ground-subtle">
              {clerkId ? "Points are switched off under Benefits → Loyalty." : "Points need an account."}
            </p>
          )}

          {credits.length > 0 ? (
            <section>
              <h2 className={PANEL_TITLE}>Discovery credits</h2>
              <AdminTable headers={["Worth", "Balance", "Status", "Expires", { label: "Open", hidden: true }]}>
                {credits.map((credit) => (
                  <AdminRow key={credit.id}>
                    <AdminCell>{egp(credit.amountInCents)}</AdminCell>
                    <AdminCell muted>{egp(credit.balanceInCents)}</AdminCell>
                    <AdminCell>{label(credit.status)}</AdminCell>
                    <AdminCell muted>{stamp(credit.expiresAt)}</AdminCell>
                    <AdminCell>
                      <AdminLink href={`${creditsPath}/${credit.id}`} className="text-ground-accent">Open</AdminLink>
                    </AdminCell>
                  </AdminRow>
                ))}
              </AdminTable>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* ── Messages ─────────────────────────────── */}
      {tab === "messages" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className={PANEL}>
            <h2 className={PANEL_TITLE}>Account invitation</h2>
            {invitation ? (
              <dl>
                <Row term="Sent">{stamp(invitation.createdAt, true)}</Row>
                <Row term="State">{label(invitation.status)}</Row>
                <Row term="Language">{invitation.locale === "ar" ? "Arabic" : "English"}</Row>
              </dl>
            ) : (
              <p className="text-[13px] text-ground-muted">
                {person.hasAccount ? "Opened an account without an invitation." : "Not invited yet."}
              </p>
            )}
          </section>

          <section className={PANEL}>
            <h2 className={PANEL_TITLE}>Email delivery</h2>
            {deliveryIssue ? (
              <DeliveryIssueNote issue={deliveryIssue} />
            ) : (
              <p className="text-[13px] text-ground-muted">No delivery problems reported for this address.</p>
            )}
          </section>

          <section className={`${PANEL} lg:col-span-2`}>
            <h2 className={PANEL_TITLE}>Campaign letters</h2>
            {campaigns.length === 0 ? (
              <p className="text-[13px] text-ground-muted">No campaign letters sent to this address yet.</p>
            ) : (
              <ul className="space-y-2">
                {campaigns.map((campaign) => (
                  <li key={campaign.campaignId} className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                    <AdminLink href={localizePath(activeLocale, `/admin/campaigns/${campaign.campaignId}`)} className="text-ground">
                      {campaign.name}
                      {campaign.subject ? <span className="ms-2 text-ground-muted">“{campaign.subject}”</span> : null}
                    </AdminLink>
                    <span className={campaign.failed ? "text-danger" : "text-ground-subtle"}>
                      {campaign.failed ? "Failed" : stamp(campaign.sentAt, true)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
