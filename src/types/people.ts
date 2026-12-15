/**
 * People — one row per person the house knows, whatever brought them in.
 *
 * Mirrors `supabase/sql/0107_people_directory.sql`. A person may be a buyer,
 * an account holder, a newsletter reader, someone given a private code, or any
 * mix; the row says which. (prompts/admin-people-and-benefits.md, Stage 3)
 */

/** The filter chips on People, and `people_summary(filter_by)`. */
export type PeopleFilter =
  | ""
  | "customers"
  | "registered"
  | "guest"
  | "newsletter"
  | "newsletter_only"
  | "codes"
  | "no_order";

export const PEOPLE_FILTERS: readonly Exclude<PeopleFilter, "">[] = [
  "customers",
  "registered",
  "guest",
  "newsletter",
  "newsletter_only",
  "codes",
  "no_order",
];

export type PeopleSort = "newest" | "recent";

/** What last happened with this person, for the "Last activity" column. */
export type PersonActivity = "ORDER" | "ACCOUNT" | "NEWSLETTER" | "CODE";

export interface Person {
  /**
   * `"User".id` for an account, the directory key for a guest, and
   * `sub:<id>` for an address that is only on the newsletter or only holds a
   * code. Opaque — the profile page passes it back as it came.
   */
  id: string;
  clerkId: string | null;
  email: string | null;
  name: string | null;
  phone: string | null;
  hasAccount: boolean;
  orderCount: number;
  /** PAID orders that were not cancelled or refunded. */
  paidInCents: number;
  /** UNPAID orders still open — cash on delivery not yet collected, and the like. */
  awaitingInCents: number;
  lastOrderAt: string | null;
  joinedAt: string | null;
  locale: string;
  /** The box on the customer's own account. */
  accountOptIn: boolean;
  accountOptInAt: string | null;
  /** The newsletter list row, if any: SUBSCRIBED or UNSUBSCRIBED. */
  newsletterStatus: string | null;
  /** HOME_FORM, POPUP, SIGN_UP or ADMIN. */
  newsletterSource: string | null;
  /** When they joined (if on the list) or left (if not). */
  newsletterAt: string | null;
  /** On the list by either record — the list row or the account box. */
  onNewsletter: boolean;
  /** Private codes this address can still use. */
  codesHeld: number;
  lastActivityAt: string | null;
  lastActivityKind: PersonActivity | null;
}

export interface PeoplePage {
  people: readonly Person[];
  /** Matching people before the limit. */
  total: number;
}

export interface PeopleCounts {
  everyone: number;
  customers: number;
  registered: number;
  guest: number;
  newsletter: number;
  newsletter_only: number;
  codes: number;
  no_order: number;
}

/** A private code an address holds, for the Perks tab. */
export interface PersonCode {
  id: string;
  code: string;
  issuedAt: string;
  expiresAt: string | null;
  usedAt: string | null;
  usedOrderNumber: string | null;
}
