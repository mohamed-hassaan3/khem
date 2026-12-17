import "server-only";

import { z } from "zod";

import { getSupabaseAdmin } from "@/src/lib/supabase";

/**
 * "Your privilege ends soon" (prompts/privilege-ending-reminder.md, 0120):
 * the proposer, the claim, and what the letter needs. Decided in Postgres, as
 * every reminder is, so two runs can never both send.
 */

function logFailure(query: string, message: string): void {
  console.error(`[privilege-reminders] ${query} failed: ${message}`);
}

/** Grant ids whose code ends between `minHours` and `maxHours` from now. */
export async function listGrantsAwaitingExpiryReminder(
  minHours: number,
  maxHours: number,
  maxRows: number,
): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("grants_awaiting_expiry_reminder", {
    min_hours: minHours,
    max_hours: maxHours,
    max_rows: maxRows,
  });
  if (error) {
    logFailure("listGrantsAwaitingExpiryReminder", error.message);
    return [];
  }
  const parsed = z.array(z.string()).safeParse(data);
  return parsed.success ? parsed.data : [];
}

/** Claim one grant before writing. `false` means do not send. */
export async function markGrantExpiryReminded(grantId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { data, error } = await supabase.rpc("mark_grant_expiry_reminded", { grant_id: grantId });
  if (error) {
    logFailure("markGrantExpiryReminded", error.message);
    return false;
  }
  return data === true;
}

const recipientSchema = z.object({
  email: z.string().email(),
  firstName: z.string().nullable().default(null),
  locale: z.enum(["en", "ar"]).catch("en"),
  code: z.string(),
  kind: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.number(),
  minimumOrderInCents: z.number().nullable().transform((v) => v ?? 0),
  appliesToAll: z.boolean(),
  endsAt: z.string(),
  unsubscribeToken: z.string().min(16),
});

export type PrivilegeReminderRecipient = z.infer<typeof recipientSchema>;

export async function getGrantExpiryRecipient(
  grantId: string,
): Promise<PrivilegeReminderRecipient | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("grant_expiry_recipient", { grant_id: grantId });
  if (error) {
    logFailure("getGrantExpiryRecipient", error.message);
    return null;
  }
  const parsed = recipientSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}
