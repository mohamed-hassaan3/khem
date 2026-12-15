import { Download, Gift, UserPlus } from "lucide-react";

import AdminLink from "@/src/components/admin/AdminLink";
import AdminSearch from "@/src/components/admin/AdminSearch";
import FilterChips from "@/src/components/admin/FilterChips";
import {
  AdminCell,
  AdminEmpty,
  AdminLinkButton,
  AdminPageHeader,
  AdminRow,
  AdminTable,
} from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { searchTerm } from "@/src/lib/admin/filter";
import { egp } from "@/src/lib/admin/money";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { SHOP_TIME_ZONE } from "@/src/lib/shop-time";
import { listInvitations } from "@/src/services/admin/invitations";
import {
  PEOPLE_PER_PAGE,
  getPeopleCounts,
  listPeople,
  readPeopleFilter,
  readPeopleSort,
} from "@/src/services/admin/people";
import type { PeopleSort, Person, PersonActivity } from "@/src/types/people";

/**
 * People — everyone the house knows, one row per person.
 *
 * Buyers (with or without an account), account holders, newsletter readers and
 * anyone given a private code, joined on email by `people_directory`
 * (`supabase/sql/0107_people_directory.sql`). Each row answers three questions
 * at a glance: did they buy, do they have an account, are they on the
 * newsletter. (prompts/admin-people-and-benefits.md, Stage 3)
 *
 * Newsletter status reads both records — the list row and the account's own
 * box — so a registered subscriber is never shown as unsubscribed. The two are
 * not merged; that is a separate task.
 *
 * Spend is **paid** money. Unpaid open orders (cash on delivery not yet
 * collected, an abandoned card payment) are shown apart as "awaiting".
 *
 * "Invited" comes from Clerk, which is the register of invitations; if Clerk
 * cannot be reached the column simply falls back to "No account".
 */

export const dynamic = "force-dynamic";

function readParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw : "";
}

function readPage(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(readParam(value), 10);
  return Number.isFinite(parsed) && parsed > 1 ? parsed : 1;
}

function shortDate(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date(iso));
}

/** Every other param kept, the page reset, and `newest` written as nothing. */
function withParams(
  basePath: string,
  query: Record<string, string | string[] | undefined>,
  changes: Record<string, string | null>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || key in changes || key === "account") continue;
    params.set(key, Array.isArray(value) ? (value[0] ?? "") : value);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
  }
  const search = params.toString();
  return search.length > 0 ? `${basePath}?${search}` : basePath;
}

const SORTS: readonly { value: PeopleSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "recent", label: "Recent activity" },
];

const ACTIVITY: Record<PersonActivity, string> = {
  ORDER: "Order",
  ACCOUNT: "Opened an account",
  NEWSLETTER: "Joined the newsletter",
  CODE: "Given a code",
};

const SOURCE: Record<string, string> = {
  HOME_FORM: "Home form",
  POPUP: "Popup",
  SIGN_UP: "Sign-up",
  ADMIN: "Desk",
};

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

function AccountChip({ person, invited }: { person: Person; invited: boolean }) {
  if (person.hasAccount) return <span className={`${CHIP} border-gold/50 text-ground-accent`}>Registered</span>;
  if (invited) return <span className={`${CHIP} border-warning/40 text-warning`}>Invited</span>;
  if (person.orderCount > 0) return <span className={`${CHIP} border-ground-border text-ground-muted`}>Guest</span>;
  return <span className="text-[12px] text-ground-subtle">No account</span>;
}

function NewsletterChip({ person }: { person: Person }) {
  if (person.onNewsletter) {
    const source = person.newsletterSource ? SOURCE[person.newsletterSource] ?? person.newsletterSource : "Account";
    return <span className={`${CHIP} border-success/40 text-success`}>On list · {source}</span>;
  }
  if (person.newsletterStatus === "UNSUBSCRIBED") {
    return <span className={`${CHIP} border-ground-border text-ground-muted`}>Left</span>;
  }
  return <span className="text-[12px] text-ground-subtle">—</span>;
}

export default async function AdminPeoplePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";

  const term = searchTerm(query);
  const page = readPage(query.page);
  const filter = readPeopleFilter(readParam(query.filter), readParam(query.account));
  const sort = readPeopleSort(readParam(query.sort));

  const [{ people, total }, counts, invitationList] = await Promise.all([
    listPeople({ search: term, filter, sort, offset: (page - 1) * PEOPLE_PER_PAGE, limit: PEOPLE_PER_PAGE }),
    getPeopleCounts(),
    listInvitations(),
  ]);

  const invited = new Set(
    invitationList.invitations
      .filter((invitation) => invitation.status === "pending")
      .map((invitation) => invitation.email.toLowerCase()),
  );

  const basePath = localizePath(activeLocale, "/admin/customers");
  const invitePath = localizePath(activeLocale, "/admin/customers/invitations");
  const lastPage = Math.max(1, Math.ceil(total / PEOPLE_PER_PAGE));
  const filtered = term.length > 0 || filter !== "";

  return (
    <>
      <AdminPageHeader
        title="People"
        description="Everyone the house knows, once each: buyers, account holders, newsletter readers and anyone given a private code. Paid is money received; cancelled and refunded orders never count."
        action={
          <div className="flex flex-wrap gap-2">
            {/* A plain link: the CSV is a download, not a page. */}
            <a
              href={`${basePath}/export`}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-ground-border px-4 text-[13px] text-ground no-underline transition-colors duration-300 hover:border-gold/40"
            >
              <Download size={14} strokeWidth={1.5} aria-hidden="true" />
              Download CSV
            </a>
            <AdminLink
              href={`${localizePath(activeLocale, "/admin/customers/give")}${
                filter || term ? `?${new URLSearchParams({ ...(filter ? { filter } : {}), ...(term ? { q: term } : {}) }).toString()}` : ""
              }`}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-ground-border px-4 text-[13px] text-ground no-underline transition-colors duration-300 hover:border-gold/40"
            >
              <Gift size={14} strokeWidth={1.5} aria-hidden="true" />
              {filter || term ? `Give a code to these ${total}` : "Give a code"}
            </AdminLink>
            <AdminLinkButton href={invitePath}>
              <UserPlus size={14} strokeWidth={1.5} />
              Invite to open an account
            </AdminLinkButton>
          </div>
        }
      />

      <AdminSearch placeholder="Name, email or phone" label="Search people by name, email or phone" />

      <FilterChips
        basePath={basePath}
        param="filter"
        active={filter}
        query={Object.fromEntries(Object.entries(query).filter(([key]) => key !== "account"))}
        chips={[
          { value: "", label: "Everyone", count: counts.everyone },
          { value: "customers", label: "Customers", count: counts.customers },
          { value: "registered", label: "Registered", count: counts.registered },
          { value: "guest", label: "Guests", count: counts.guest },
          { value: "newsletter", label: "On newsletter", count: counts.newsletter },
          { value: "newsletter_only", label: "Newsletter only", count: counts.newsletter_only },
          { value: "codes", label: "Holds a code", count: counts.codes },
          { value: "no_order", label: "Account, no order", count: counts.no_order },
        ]}
      />

      {people.length === 0 ? (
        <AdminEmpty
          message={
            filtered
              ? "Nobody matches."
              : "Nobody yet. Orders, sign-ups and newsletter readers all appear here."
          }
        />
      ) : (
        <>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-[12px] text-ground-muted">
              {total} {total === 1 ? "person" : "people"}
              {filtered ? " matching" : ""}
            </p>

            <nav aria-label="Sort people" className="flex items-center gap-1 text-[12px]">
              <span className="me-1 text-ground-subtle">Sort</span>
              {SORTS.map((option) => {
                const isActive = option.value === sort;
                return (
                  <AdminLink
                    key={option.value}
                    href={withParams(basePath, query, { sort: option.value === "newest" ? null : option.value, page: null })}
                    scroll={false}
                    aria-current={isActive ? "true" : undefined}
                    className={`inline-flex h-8 items-center rounded-md px-2.5 no-underline transition-colors duration-300 ${
                      isActive ? "bg-ground/[0.06] text-ground" : "text-ground-muted hover:text-ground"
                    }`}
                  >
                    {option.label}
                  </AdminLink>
                );
              })}
            </nav>
          </div>

          <AdminTable
            headers={[
              "Person",
              "Customer",
              "Account",
              "Newsletter",
              "Codes",
              "Paid",
              "Last activity",
              { label: "Actions", hidden: true },
            ]}
          >
            {people.map((person) => {
              const isInvited = !person.hasAccount && Boolean(person.email && invited.has(person.email));
              return (
                <AdminRow key={person.id}>
                  <AdminCell>
                    {/* No name (a newsletter reader, a code holder): the email leads. */}
                    {person.name ? (
                      <span className="block">
                        <bdi>{person.name}</bdi>
                      </span>
                    ) : null}
                    {person.email ? (
                      <span
                        dir="ltr"
                        className={person.name ? "mt-0.5 block break-all text-[12px] text-ground-muted" : "block break-all"}
                      >
                        {person.email}
                      </span>
                    ) : null}
                    {person.phone ? (
                      <span dir="ltr" className="mt-0.5 block text-[12px] text-ground-muted">
                        {person.phone}
                      </span>
                    ) : null}
                  </AdminCell>

                  <AdminCell muted>
                    {person.orderCount > 0
                      ? `${person.orderCount} ${person.orderCount === 1 ? "order" : "orders"}`
                      : "No orders"}
                  </AdminCell>

                  <AdminCell>
                    <AccountChip person={person} invited={isInvited} />
                  </AdminCell>

                  <AdminCell>
                    <NewsletterChip person={person} />
                  </AdminCell>

                  <AdminCell>
                    {person.codesHeld > 0 ? (
                      <span className={`${CHIP} border-gold/40 text-ground-accent`}>
                        {person.codesHeld} {person.codesHeld === 1 ? "code" : "codes"}
                      </span>
                    ) : (
                      <span className="text-[12px] text-ground-subtle">—</span>
                    )}
                  </AdminCell>

                  <AdminCell>
                    <span className="block whitespace-nowrap">{person.paidInCents > 0 ? egp(person.paidInCents) : "—"}</span>
                    {person.awaitingInCents > 0 ? (
                      <span className="mt-0.5 block whitespace-nowrap text-[11px] text-warning">
                        {egp(person.awaitingInCents)} awaiting
                      </span>
                    ) : null}
                  </AdminCell>

                  <AdminCell muted>
                    <span className="block whitespace-nowrap">{shortDate(person.lastActivityAt)}</span>
                    {person.lastActivityKind ? (
                      <span className="mt-0.5 block text-[11px] text-ground-subtle">{ACTIVITY[person.lastActivityKind]}</span>
                    ) : null}
                  </AdminCell>

                  <AdminCell>
                    <span className="flex flex-wrap items-center gap-2">
                      <AdminLink
                        href={`${basePath}/${encodeURIComponent(person.id)}`}
                        className="inline-flex h-9 items-center rounded-lg border border-ground-border px-3 text-[12px] text-ground no-underline hover:border-gold/40"
                      >
                        Open
                      </AdminLink>
                      {!person.hasAccount && !isInvited && person.email ? (
                        <AdminLink
                          href={`${invitePath}?email=${encodeURIComponent(person.email)}`}
                          className="inline-flex h-9 items-center rounded-lg border border-ground-border px-3 text-[12px] text-ground-accent no-underline hover:border-gold/40"
                        >
                          Invite
                        </AdminLink>
                      ) : null}
                    </span>
                  </AdminCell>
                </AdminRow>
              );
            })}
          </AdminTable>

          {lastPage > 1 ? (
            <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-4">
              {page > 1 ? (
                <AdminLink
                  href={withParams(basePath, query, { page: page - 1 > 1 ? String(page - 1) : null })}
                  className="inline-flex h-10 items-center rounded-lg border border-ground-border px-4 text-[13px] text-ground no-underline hover:border-gold/40"
                >
                  Previous
                </AdminLink>
              ) : (
                <span />
              )}
              <span className="text-[12px] text-ground-muted">
                Page {page} of {lastPage}
              </span>
              {page < lastPage ? (
                <AdminLink
                  href={withParams(basePath, query, { page: String(page + 1) })}
                  className="inline-flex h-10 items-center rounded-lg border border-ground-border px-4 text-[13px] text-ground no-underline hover:border-gold/40"
                >
                  Next
                </AdminLink>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}
