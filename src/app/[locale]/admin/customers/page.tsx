import { Download, UserPlus } from "lucide-react";

import AdminLink from "@/src/components/admin/AdminLink";
import FilterChips from "@/src/components/admin/FilterChips";

import AdminSearch from "@/src/components/admin/AdminSearch";
import {
  AdminCell,
  AdminEmpty,
  AdminLinkButton,
  AdminPageHeader,
  AdminRow,
  AdminTable,
} from "@/src/components/admin/AdminTable";
import { egp } from "@/src/lib/admin/money";
import { searchTerm } from "@/src/lib/admin/filter";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import {
  CUSTOMERS_PER_PAGE,
  listAdminCustomers,
  listAllAdminCustomers,
  readCustomerSort,
  type CustomerSort,
} from "@/src/services/admin/customers";
import { SHOP_TIME_ZONE } from "@/src/lib/shop-time";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * The customer directory.
 *
 * ## Why guests are here
 *
 * Plenty of orders carry a name and an email but no account: guest checkouts
 * and phone / WhatsApp orders (the shop is online only since 2026-12-15 —
 * these were "walk-ins" before). A screen driven by the `"User"` table would
 * miss them. `customer_directory` in `supabase/sql/0024_customers.sql` unions
 * the two populations and keys them on email, so a customer who checks out as
 * a guest and later opens an account is one person with one lifetime spend.
 *
 * The **Account** column is what distinguishes them, and it is a fact worth
 * showing rather than hiding: it is the difference between somebody the house
 * can email a password reset to and somebody it can only telephone.
 *
 * ## Newest first
 *
 * The default order is by `joinedAt` — registration for an account, first
 * purchase for a guest — so somebody who has just signed up or accepted an
 * invitation is at the top rather than below everyone who ever bought
 * something. "Recent order" is the old order. Both live in
 * `customer_summary(sort_by)` (0103), so paging stays exact.
 *
 * ## Why searching and paging happen in the query
 *
 * Unlike the catalog lists — small, already fetched whole, filtered in memory
 * by `src/lib/admin/filter.ts` — the directory grows with every sale. That file
 * names the exit: "a `text_search` RPC — a real function with real parameters".
 * `customer_summary()` is it, which is also why a `%` typed into the box is a
 * percent sign rather than a wildcard.
 */

export const dynamic = "force-dynamic";

/** How many rows an account-filtered view reads before paging them itself. */
const FILTER_WINDOW = 2000;

function readParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw : "";
}

/** `?page=` is 1-based for the reader and 0-based for the query. */
function readPage(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(readParam(value), 10);
  return Number.isFinite(parsed) && parsed > 1 ? parsed : 1;
}

function joinedOn(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date(iso));
}

/**
 * The list under a different order: every other param kept, the page reset,
 * and `newest` — the default — written as no param at all.
 */
function sortHref(
  basePath: string,
  query: Record<string, string | string[] | undefined>,
  sort: CustomerSort,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (key === "page" || key === "sort" || value === undefined) continue;
    params.set(key, Array.isArray(value) ? (value[0] ?? "") : value);
  }

  if (sort !== "newest") params.set("sort", sort);

  const search = params.toString();
  return search.length > 0 ? `${basePath}?${search}` : basePath;
}

const SORTS: readonly { value: CustomerSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "recent", label: "Recent order" },
];

/** Carries the search term across a page change, and vice versa. */
function pageHref(
  basePath: string,
  query: Record<string, string | string[] | undefined>,
  page: number,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (key === "page" || value === undefined) continue;
    params.set(key, Array.isArray(value) ? (value[0] ?? "") : value);
  }

  if (page > 1) params.set("page", String(page));

  const search = params.toString();
  return search.length > 0 ? `${basePath}?${search}` : basePath;
}

export default async function AdminCustomersPage({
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
  const accountParam = readParam(query.account);
  // "walkin" is the pre-2026-12-15 spelling of "guest"; old links still work.
  const account =
    accountParam === "registered" ? "registered" : accountParam === "guest" || accountParam === "walkin" ? "guest" : null;
  const sort = readCustomerSort(readParam(query.sort));

  /*
   * `customer_summary` pages and searches but cannot filter by account, and
   * changing it is a migration. With an account filter the page reads up to
   * FILTER_WINDOW rows and pages them here instead — exact while the house has
   * fewer customers than that, which it does by a wide margin.
   */
  const source = account
    ? { customers: await listAllAdminCustomers(term, FILTER_WINDOW, sort), total: 0 }
    : await listAdminCustomers({
        search: term,
        sort,
        offset: (page - 1) * CUSTOMERS_PER_PAGE,
        limit: CUSTOMERS_PER_PAGE,
      });
  const matching = account
    ? source.customers.filter((customer) =>
        account === "registered" ? customer.hasAccount : !customer.hasAccount,
      )
    : source.customers;
  const customers = account
    ? matching.slice((page - 1) * CUSTOMERS_PER_PAGE, page * CUSTOMERS_PER_PAGE)
    : matching;
  const total = account ? matching.length : source.total;

  const basePath = localizePath(activeLocale, "/admin/customers");
  const invitePath = localizePath(activeLocale, "/admin/customers/invitations");
  const lastPage = Math.max(1, Math.ceil(total / CUSTOMERS_PER_PAGE));

  return (
    <>
      <AdminPageHeader
        title="People"
        description="Everyone who has bought or opened an account. Spend leaves out cancelled and refunded orders. Newsletter readers are on the Newsletter list tab."
        action={
          <div className="flex flex-wrap gap-2">
            {/* A plain link: the CSV is a download, not a page. */}
            <a
              href={sort === "newest" ? `${basePath}/export` : `${basePath}/export?sort=${sort}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-ground-border px-4 text-[13px] text-ground no-underline transition-colors duration-300 hover:border-gold/40"
            >
              <Download size={14} strokeWidth={1.5} aria-hidden="true" />
              Download CSV
            </a>
            <AdminLinkButton href={invitePath}>
              <UserPlus size={14} strokeWidth={1.5} />
              Invite to open an account
            </AdminLinkButton>
          </div>
        }
      />

      <AdminSearch placeholder="Name, email or phone" label="Search customers by name, email or phone" />

      <FilterChips
        basePath={basePath}
        param="account"
        active={account ?? ""}
        query={query}
        chips={[
          { value: "", label: "Everyone" },
          { value: "registered", label: "Registered" },
          { value: "guest", label: "Guest" },
        ]}
      />

      {customers.length === 0 ? (
        <AdminEmpty
          message={
            term.length > 0 || account
              ? "Nobody matches."
              : "Nobody yet. Record an order or invite someone to open an account, and they appear here."
          }
        />
      ) : (
        <>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-[12px] text-ground-muted">
              {total} {total === 1 ? "customer" : "customers"}
              {term.length > 0 || account ? " matching" : ""}
            </p>

            {/*
             * The order, as a quiet two-way switch beside the count rather than
             * a second row of chips: it re-orders the list, it does not filter
             * it, and it should not compete with "Everyone / Registered".
             */}
            <nav aria-label="Sort customers" className="flex items-center gap-1 text-[12px]">
              <span className="me-1 text-ground-subtle">Sort</span>
              {SORTS.map((option) => {
                const isActive = option.value === sort;
                return (
                  <AdminLink
                    key={option.value}
                    href={sortHref(basePath, query, option.value)}
                    scroll={false}
                    aria-current={isActive ? "true" : undefined}
                    className={`inline-flex h-8 items-center rounded-md px-2.5 no-underline transition-colors duration-300 ${
                      isActive
                        ? "bg-ground/[0.06] text-ground"
                        : "text-ground-muted hover:text-ground"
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
              "Customer",
              "Email",
              "Account",
              "Orders",
              "Lifetime spend",
              "Joined",
              { label: "Actions", hidden: true },
            ]}
          >
            {customers.map((customer) => (
              <AdminRow key={customer.id}>
                <AdminCell>
                  <span className="block">
                    <bdi>{customer.name ?? "Unnamed"}</bdi>
                  </span>
                  {customer.phone ? (
                    <span dir="ltr" className="mt-0.5 block text-[12px] text-ground-muted">
                      {customer.phone}
                    </span>
                  ) : null}
                  {customer.marketingOptIn ? (
                    <span className="mt-1 inline-flex h-5 items-center rounded-full border border-gold/40 px-2 text-[10px] text-ground-accent">
                      Subscribed
                    </span>
                  ) : null}
                </AdminCell>

                <AdminCell>
                  {customer.email ? (
                    <span dir="ltr" className="break-all">{customer.email}</span>
                  ) : (
                    <span className="text-ground-muted">No email</span>
                  )}
                </AdminCell>

                <AdminCell>
                  <span
                    className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] ${
                      customer.hasAccount
                        ? "border-gold/50 text-ground-accent"
                        : "border-ground-border text-ground-muted"
                    }`}
                  >
                    {customer.hasAccount ? "Registered" : "Guest"}
                  </span>
                </AdminCell>

                <AdminCell muted>{customer.orderCount}</AdminCell>
                <AdminCell>{egp(customer.lifetimeSpendInCents)}</AdminCell>
                <AdminCell muted>{joinedOn(customer.joinedAt)}</AdminCell>

                <AdminCell>
                  <span className="flex flex-wrap items-center gap-2">
                    <AdminLink
                      href={`${basePath}/${encodeURIComponent(customer.id)}`}
                      className="inline-flex h-9 items-center rounded-lg border border-ground-border px-3 text-[12px] text-ground no-underline hover:border-gold/40"
                    >
                      Open
                    </AdminLink>
                    {!customer.hasAccount && customer.email ? (
                      <AdminLink
                        href={`${invitePath}?email=${encodeURIComponent(customer.email)}`}
                        className="inline-flex h-9 items-center rounded-lg border border-ground-border px-3 text-[12px] text-ground-accent no-underline hover:border-gold/40"
                      >
                        Invite
                      </AdminLink>
                    ) : null}
                  </span>
                </AdminCell>
              </AdminRow>
            ))}
          </AdminTable>

          {lastPage > 1 ? (
            <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-4">
              {page > 1 ? (
                <AdminLink
                  href={pageHref(basePath, query, page - 1)}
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
                  href={pageHref(basePath, query, page + 1)}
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
