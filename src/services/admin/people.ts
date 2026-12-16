import "server-only";

/**
 * People — the Desk's one list of everyone the house knows.
 *
 * Reads `people_directory`, `people_summary()` and `people_counts()`
 * (`supabase/sql/0107_people_directory.sql`). Read only: nothing here writes,
 * and consent is shown, never set. Service role only — the view and both
 * functions are revoked from the public roles, so these reads must stay behind
 * `requireAdmin()` in the pages that call them.
 *
 * The search term is passed as a parameter; the function compares with
 * `position()`, so a `%` someone types is a percent sign, not a wildcard.
 */

import { getSupabaseAdmin } from "@/src/lib/supabase";
import {
  parseList,
  toPeopleCounts,
  toPerson,
  toPersonCode,
  toPersonWithTotal,
} from "@/src/schemas/db/people";
import {
  PEOPLE_FILTERS,
  type PeopleCounts,
  type PeopleFilter,
  type PeoplePage,
  type PeopleSort,
  type Person,
  type PersonCode,
} from "@/src/types/people";

export const PEOPLE_PER_PAGE = 50;

const EMPTY_COUNTS: PeopleCounts = {
  everyone: 0,
  customers: 0,
  registered: 0,
  guest: 0,
  newsletter: 0,
  newsletter_only: 0,
  codes: 0,
  no_order: 0,
};

function logFailure(query: string, message: string): void {
  console.error(`[admin/people] ${query} failed: ${message}`);
}

/** `?filter=` from the URL; the old `?account=walkin|guest|registered` still works. */
export function readPeopleFilter(filter: string, account = ""): PeopleFilter {
  const match = PEOPLE_FILTERS.find((value) => value === filter);
  if (match) return match;
  if (account === "registered") return "registered";
  if (account === "guest" || account === "walkin") return "guest";
  return "";
}

export function readPeopleSort(value: string): PeopleSort {
  return value === "recent" ? "recent" : "newest";
}

export async function listPeople(options: {
  search?: string;
  filter?: PeopleFilter;
  sort?: PeopleSort;
  offset?: number;
  limit?: number;
}): Promise<PeoplePage> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { people: [], total: 0 };

  const { data, error } = await supabase.rpc("people_summary", {
    search_term: options.search ?? "",
    filter_by: options.filter ?? "",
    sort_by: options.sort ?? "newest",
    limit_count: options.limit ?? PEOPLE_PER_PAGE,
    offset_count: options.offset ?? 0,
  });

  if (error) {
    logFailure("listPeople", error.message);
    return { people: [], total: 0 };
  }

  const rows = parseList(Array.isArray(data) ? data : [], toPersonWithTotal);
  return { people: rows.map((row) => row.person), total: rows[0]?.total ?? 0 };
}

export async function getPeopleCounts(): Promise<PeopleCounts> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return EMPTY_COUNTS;

  const { data, error } = await supabase.rpc("people_counts");
  if (error) {
    logFailure("getPeopleCounts", error.message);
    return EMPTY_COUNTS;
  }

  const row = Array.isArray(data) ? data[0] : data;
  return toPeopleCounts(row) ?? EMPTY_COUNTS;
}

/** One person by the id the list linked to. */
export async function getPerson(id: string): Promise<Person | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("people_directory")
    .select("*")
    .eq("id", id)
    .limit(1);

  if (error) {
    logFailure("getPerson", error.message);
    return null;
  }

  return parseList(data ?? [], toPerson)[0] ?? null;
}

/**
 * Every private code given to this address, newest first.
 *
 * Matched case-insensitively: grants store the address as typed, and a
 * customer who writes their email with a capital letter is the same person.
 * `ilike` with the `%` and `_` escaped is an exact, case-blind match.
 */
export async function listPersonCodes(email: string | null): Promise<PersonCode[]> {
  if (!email) return [];
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const exact = email.replace(/[\\%_]/g, (character) => `\\${character}`);
  const { data, error } = await supabase
    .from("discount_grants")
    .select("id, issuedAt, expiresAt, usedAt, discounts(code), Order:usedOrderId(orderNumber)")
    .ilike("email", exact)
    .order("issuedAt", { ascending: false })
    .limit(50);

  if (error) {
    logFailure("listPersonCodes", error.message);
    return [];
  }

  return parseList(data ?? [], toPersonCode);
}

/** A campaign letter that reached this address, for the Messages tab. */
export interface PersonCampaign {
  campaignId: string;
  name: string;
  subject: string;
  sentAt: string | null;
  failed: boolean;
}

/** Campaign letters sent to this address, newest first. */
export async function listPersonCampaigns(email: string | null): Promise<PersonCampaign[]> {
  if (!email) return [];
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const exact = email.replace(/[\\%_]/g, (character) => `\\${character}`);
  const { data, error } = await supabase
    .from("campaign_sends")
    .select("campaignId, sentAt, error, campaigns(name, subject)")
    .ilike("email", exact)
    .order("sentAt", { ascending: false, nullsFirst: false })
    .limit(30);

  if (error) {
    logFailure("listPersonCampaigns", error.message);
    return [];
  }

  return (data ?? []).flatMap((row) => {
    const record = row as {
      campaignId?: unknown;
      sentAt?: unknown;
      error?: unknown;
      campaigns?: { name?: unknown; subject?: unknown } | null;
    };
    if (typeof record.campaignId !== "string" || !record.campaigns) return [];
    return [
      {
        campaignId: record.campaignId,
        name: typeof record.campaigns.name === "string" ? record.campaigns.name : "Campaign",
        subject: typeof record.campaigns.subject === "string" ? record.campaigns.subject : "",
        sentAt: typeof record.sentAt === "string" ? record.sentAt : null,
        failed: typeof record.error === "string" && record.error.length > 0,
      },
    ];
  });
}
