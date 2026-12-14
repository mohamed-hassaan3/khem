import "server-only";

/**
 * Open email delivery problems, by address (prompts/email-delivery-alerts.md).
 * Written by `/api/webhooks/resend`; read here for the admin's Invitations and
 * customer pages, which are behind `requireAdmin()`.
 *
 * Degrades to "no problems": if the table is missing (migration not applied,
 * stale PostgREST cache) the pages render exactly as before, minus the badge.
 */

import { getSupabaseAdmin } from "@/src/lib/supabase";
import { deliveryIssueRowSchema, type DeliveryIssue } from "@/src/schemas/db/email-delivery";

export type { DeliveryIssue };

const COLUMNS = "email, kind, reason, subject, lastEventAt";

/** PostgREST puts the list in the URL; keep each request well inside it. */
const CHUNK = 100;

function parseRows(rows: unknown): DeliveryIssue[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const parsed = deliveryIssueRowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Open problems for these addresses, keyed by lowercased address. */
export async function getDeliveryIssues(emails: readonly string[]): Promise<Record<string, DeliveryIssue>> {
  const supabase = getSupabaseAdmin();
  const wanted = [...new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean))];
  if (!supabase || wanted.length === 0) return {};

  const found: Record<string, DeliveryIssue> = {};
  for (let start = 0; start < wanted.length; start += CHUNK) {
    const { data, error } = await supabase
      .from("EmailDeliveryIssue")
      .select(COLUMNS)
      .in("email", wanted.slice(start, start + CHUNK))
      .not("kind", "is", null);
    if (error) {
      console.error(`[admin] delivery issues unavailable: ${error.message}`);
      return {};
    }
    for (const issue of parseRows(data)) found[issue.email] = issue;
  }
  return found;
}

/** The open problem for one address, or null. */
export async function getDeliveryIssue(email: string | null | undefined): Promise<DeliveryIssue | null> {
  if (!email) return null;
  const issues = await getDeliveryIssues([email]);
  return issues[email.trim().toLowerCase()] ?? null;
}
