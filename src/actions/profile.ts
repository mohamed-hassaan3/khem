"use server";

/**
 * The customer's phone number — the one profile field the site owns.
 * (prompts/admin-newest-search-phone-auth-loading.md)
 *
 * Name and email belong to Clerk and are edited in its sheet. Phone is not a
 * Clerk field on this instance (turning it on would mean SMS verification for
 * what is only a delivery contact), so it lives on `"User".phone`, which the
 * admin's customer screens already read and which checkout pre-fills from.
 *
 * Same rules as `./addresses.ts`: the owner comes from the session and never
 * from the payload, `ensureUserRowId()` resolves (or creates) the row, and
 * the update is scoped to that row id. The number is never logged.
 */

import { getViewer } from "@/src/lib/auth";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import { profilePhoneSchema } from "@/src/schemas/profile";
import { ensureUserRowId } from "@/src/services/account";

export type ProfilePhoneResult =
  | { ok: true; phone: string | null }
  | { ok: false; error: "unauthenticated" | "invalid" | "failed" };

/** Save the customer's phone number; an empty value removes it. */
export async function updateProfilePhone(input: unknown): Promise<ProfilePhoneResult> {
  const parsed = profilePhoneSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const viewer = await getViewer();
  if (viewer === null) return { ok: false, error: "unauthenticated" };

  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false, error: "failed" };

  const userId = await ensureUserRowId(viewer);
  if (userId === null) return { ok: false, error: "failed" };

  const phone = parsed.data.phone.length > 0 ? parsed.data.phone : null;

  const { error } = await supabase
    .from("User")
    .update({ phone, updatedAt: new Date().toISOString() })
    // The access control: the row the session resolved to, and no other.
    .eq("id", userId);

  if (error) {
    console.error(`[profile] phone update failed: ${error.message}`);
    return { ok: false, error: "failed" };
  }

  return { ok: true, phone };
}
