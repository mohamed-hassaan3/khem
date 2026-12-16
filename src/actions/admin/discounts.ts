"use server";

/**
 * Discount writes.
 *
 * ## Trust model, restated
 *
 * A Server Action is a public HTTP endpoint. `requireAdmin()` is the first
 * statement of every export, and every input is parsed by
 * `schemas/discounts.ts` before a value reaches a query.
 *
 * These actions govern **what a customer is charged**, which makes them the
 * most consequential writes in the dashboard after the order functions
 * themselves. Nothing here computes a price: they describe a rule, and
 * `resolve_discount()` applies it inside the order transaction.
 *
 * ## Why these revalidate the storefront
 *
 * A code is validated at checkout, which is dynamic, so until the offer popup
 * landed nothing here needed to re-render a page. It does now: the popup prints
 * what the **welcome** offer is worth, read from `discounts."isWelcome"` by the
 * prerendered root layout. Editing that campaign — its percentage, its window,
 * its switch, or moving the flag to another code — changes a sentence on every
 * page, so every write here calls `revalidateMarketing()`. Doing it
 * unconditionally rather than only for the welcome row is deliberate: the flag
 * moves between rows by trigger (`0030`), so "did this edit touch the welcome
 * offer" is not a question this file can answer correctly.
 *
 * ## Deactivating is not deleting
 *
 * Deactivating is the reversible way to stop a code — the row, its restrictions
 * and its whole redemption history survive, and the figures on the list stay
 * truthful. Deletion is behind a confirm in the editor and cascades the
 * restrictions, the grants and the redemption ledger, which is why it should
 * almost never be used on a code that has been redeemed. Orders keep their
 * `discountCode` snapshot regardless.
 */

import { requireAdmin } from "@/src/lib/admin/auth";
import { revalidateMarketing } from "@/src/lib/admin/revalidate";
import { sendPrivateCodeMail } from "@/src/lib/email/send-welcome-mail";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { AdminActionResult } from "@/src/schemas/admin";
import {
  createDiscountSchema,
  deleteDiscountSchema,
  giveCodeSchema,
  issueGrantSchema,
  revokeGrantSchema,
  setDiscountActiveSchema,
  updateDiscountSchema,
} from "@/src/schemas/discounts";

import {
  UNCONFIGURED,
  fieldErrorsFrom,
  postgresFailure,
  type PostgresErrorLike,
} from "./shared";

function failure(error: PostgresErrorLike): AdminActionResult {
  if (error.code === "23505") {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: { code: "Another discount already uses that code." },
    };
  }

  // The database re-checks what `schemas/discounts.ts` checks — a percentage
  // above 100, an end before a start. Reaching one means the two drifted.
  if (error.code === "23514") {
    return {
      ok: false,
      message:
        "The database refused those values. A percentage must be 1–100 and an end date must follow its start.",
    };
  }

  return postgresFailure(error, "collection");
}

/**
 * Replace a code's restriction sets.
 *
 * Cleared and rewritten rather than diffed: these are two-column junctions with
 * no identity of their own and no history worth keeping, so a diff would be
 * ceremony. Inside the same request as the discount write, so a code cannot end
 * up restricted to nothing.
 */
async function writeRestrictions(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  discountId: string,
  appliesTo: string,
  productSlugs: readonly string[],
  collectionSlugs: readonly string[],
): Promise<string | null> {
  await supabase.from("discount_products").delete().eq("discountId", discountId);
  await supabase.from("discount_collections").delete().eq("discountId", discountId);

  if (appliesTo === "PRODUCTS" && productSlugs.length > 0) {
    const { error } = await supabase.from("discount_products").insert(
      productSlugs.map((productSlug) => ({ discountId, productSlug })),
    );
    if (error) return error.message;
  }

  if (appliesTo === "COLLECTIONS" && collectionSlugs.length > 0) {
    const { error } = await supabase.from("discount_collections").insert(
      collectionSlugs.map((collectionSlug) => ({ discountId, collectionSlug })),
    );
    if (error) return error.message;
  }

  return null;
}

export async function createDiscount(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = createDiscountSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  // `isWelcome` is set on the Welcome gift page only (Stage 5).
  const { productSlugs, collectionSlugs, isWelcome: _isWelcome, ...fields } = parsed.data;
  void _isWelcome;

  const { data, error } = await supabase
    .from("discounts")
    .insert(fields)
    .select("id, code")
    .maybeSingle();

  if (error) {
    console.error(`[admin] createDiscount rejected (${actor.email}): ${error.message}`);
    return failure(error as PostgresErrorLike);
  }

  if (!data) return { ok: false, message: "The discount could not be created." };

  const restrictionError = await writeRestrictions(
    supabase,
    String(data.id),
    fields.appliesTo,
    productSlugs,
    collectionSlugs,
  );

  if (restrictionError) {
    console.error(`[admin] createDiscount restrictions failed: ${restrictionError}`);
    return {
      ok: false,
      message: "The code was created, but its restrictions could not be saved.",
    };
  }

  revalidateMarketing();
  console.info(`[admin] discount created by ${actor.email} → ${String(data.code)}`);

  return {
    ok: true,
    slug: String(data.code),
    message: `${String(data.code)} created.`,
  };
}

export async function updateDiscount(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = updateDiscountSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  // `isWelcome` is set on the Welcome gift page only (Stage 5).
  const { id, productSlugs, collectionSlugs, isWelcome: _isWelcome, ...fields } = parsed.data;
  void _isWelcome;

  const { data, error } = await supabase
    .from("discounts")
    // The code itself is not in `fields` — it is the row's identity and orders
    // carry it as a snapshot.
    .update({ ...fields, updatedAt: new Date().toISOString() })
    .eq("id", id)
    .select("id, code")
    .maybeSingle();

  if (error) {
    console.error(`[admin] updateDiscount rejected (${actor.email}): ${error.message}`);
    return failure(error as PostgresErrorLike);
  }

  if (!data) return { ok: false, message: "That discount no longer exists." };

  const restrictionError = await writeRestrictions(
    supabase,
    id,
    fields.appliesTo,
    productSlugs,
    collectionSlugs,
  );

  if (restrictionError) {
    console.error(`[admin] updateDiscount restrictions failed: ${restrictionError}`);
    return { ok: false, message: "The restrictions could not be saved." };
  }

  revalidateMarketing();
  console.info(`[admin] discount updated by ${actor.email} → ${String(data.code)}`);

  return { ok: true, slug: String(data.code), message: `${String(data.code)} saved.` };
}

/** Stop or restart a code without touching its history. */
export async function setDiscountActive(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = setDiscountActiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That is not a valid change." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase
    .from("discounts")
    .update({ isActive: parsed.data.isActive, updatedAt: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .select("code")
    .maybeSingle();

  if (error) {
    console.error(`[admin] setDiscountActive rejected (${actor.email}): ${error.message}`);
    return failure(error as PostgresErrorLike);
  }

  if (!data) return { ok: false, message: "That discount no longer exists." };

  revalidateMarketing();
  console.info(
    `[admin] ${actor.email} ${parsed.data.isActive ? "activated" : "deactivated"} ${String(data.code)}`,
  );

  return {
    ok: true,
    slug: String(data.code),
    message: parsed.data.isActive
      ? `${String(data.code)} is live.`
      : `${String(data.code)} is no longer accepted.`,
  };
}

export async function deleteDiscount(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = deleteDiscountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That is not a valid discount." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase
    .from("discounts")
    .delete()
    .eq("id", parsed.data.id)
    .select("code")
    .maybeSingle();

  if (error) {
    console.error(`[admin] deleteDiscount rejected (${actor.email}): ${error.message}`);
    return failure(error as PostgresErrorLike);
  }

  if (!data) return { ok: false, message: "That discount no longer exists." };

  revalidateMarketing();
  console.info(`[admin] discount deleted by ${actor.email} → ${String(data.code)}`);

  return { ok: true, slug: String(data.code), message: "Discount removed." };
}

/**
 * Invite one address to an invitation-only code.
 *
 * ## Why this exists
 *
 * `discounts."requiresGrant"` gates a code on a row in `discount_grants`, and
 * until now the only writers of that table were the welcome flows — both of
 * which issue only the single discount flagged `isWelcome`. Every other
 * invitation-only code was therefore unredeemable by construction: refused
 * `NOT_GRANTED` for everybody, forever. The detail screen said as much and
 * offered no cure.
 *
 * ## What this does not change
 *
 * Eligibility. `resolve_discount()` is untouched — the same ladder refuses the
 * same accounts for the same reasons, an address without a grant is still
 * refused, a spent grant is still `ALREADY_USED`, and an expired one still
 * expires. What changes is that an eligible address can now be created
 * deliberately, by an admin, one at a time.
 *
 * The amount, the code's terms and the expiry ceiling are all decided in
 * `issue_discount_grant()`. This action forwards an address and a number of
 * days; it computes nothing.
 */
export async function issueDiscountGrant(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = issueGrantSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase.rpc("issue_discount_grant", {
    payload: {
      code: parsed.data.code,
      email: parsed.data.email,
      expiresInDays: parsed.data.expiresInDays,
    },
  });

  if (error) {
    console.error(`[admin] issueDiscountGrant rejected (${actor.email}): ${error.message}`);

    // The function's refusals are written for the desk — "that is not an email
    // address", "X is open to anybody who has the code" — so they are printed
    // rather than translated into something vaguer.
    if (error.code === "23514") return { ok: false, message: error.message };
    return failure(error as PostgresErrorLike);
  }

  const issued =
    typeof data === "object" && data !== null && "issued" in data
      ? Boolean((data as { issued: unknown }).issued)
      : false;

  // The address is not logged. It is a customer identifier, and the code plus
  // the actor is what makes this line useful.
  console.info(
    `[admin] ${actor.email} ${issued ? "invited an address to" : "re-invited an existing holder of"} ${parsed.data.code}`,
  );

  return {
    ok: true,
    slug: parsed.data.code,
    message: issued
      ? "Code given. That address can now use it at checkout."
      : "That address can already use this code.",
  };
}

/** Withdraw an unused invitation. A spent one is part of the redemption trail. */
export async function revokeDiscountGrant(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = revokeGrantSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "That invitation could not be withdrawn." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase.rpc("revoke_discount_grant", {
    grant_id: parsed.data.grantId,
  });

  if (error) {
    console.error(`[admin] revokeDiscountGrant rejected (${actor.email}): ${error.message}`);
    return failure(error as PostgresErrorLike);
  }

  if (data !== true) {
    return {
      ok: false,
      message: "That code has already been used, so it can’t be taken back.",
    };
  }

  console.info(`[admin] ${actor.email} withdrew an invitation to ${parsed.data.code}`);

  return { ok: true, slug: parsed.data.code, message: "Taken back. That address can no longer use this code." };
}

/**
 * Give a private code to one or more people, and — unless the Desk says not
 * to — send each of them the house letter with it.
 *
 * (prompts/admin-people-and-benefits.md, Stage 4.) Eligibility is unchanged:
 * each address goes through `issue_discount_grant()`, exactly like the single
 * form before it, and checkout still runs `resolve_discount()` against it. This
 * action adds the letter, a batch, and an optional note.
 *
 * ## Who is not emailed
 *
 *  - an address on `email_suppressions` (unsubscribed, bounced, complained):
 *    the code is still given, the letter is not sent, and the result says so;
 *  - everyone, when `notify` is false (the Desk will tell them itself).
 *
 * Each letter goes in the person's own language (People's `locale`), with
 * their first name when the house has one. Letters are sent one after another
 * with a short pause, so a batch of fifty stays inside Resend's rate limit.
 *
 * Addresses are never logged — the counts and the code are.
 */
export async function giveDiscountCode(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = giveCodeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { code, emails, expiresInDays, notify, note } = parsed.data;

  const { data: discount, error: discountError } = await supabase
    .from("discounts")
    .select("code, kind, value, minimumOrderInCents, appliesTo, requiresGrant, isActive")
    .eq("code", code)
    .maybeSingle();

  if (discountError || !discount) {
    return { ok: false, message: "That code could not be found." };
  }
  if (!discount.requiresGrant) {
    return {
      ok: false,
      message: `${code} is a public code — anyone can type it, so there is nothing to give. Make it private first, or choose a private code.`,
    };
  }

  // Names, languages and refusals for the whole batch, two reads.
  const [{ data: people }, { data: suppressed }] = await Promise.all([
    supabase.from("people_directory").select("email, name, locale").in("email", emails),
    supabase.from("email_suppressions").select("email").in("email", emails),
  ]);
  const byEmail = new Map(
    (people ?? []).map((row) => [String(row.email), row as { name: string | null; locale: string | null }]),
  );
  const refused = new Set((suppressed ?? []).map((row) => String(row.email)));

  let given = 0;
  let already = 0;
  let emailed = 0;
  let notEmailed = 0;
  const failed: string[] = [];

  for (const email of emails) {
    const { data, error } = await supabase.rpc("issue_discount_grant", {
      payload: { code, email, expiresInDays },
    });

    if (error) {
      failed.push(email);
      console.error(`[admin] giveDiscountCode grant refused (${actor.email}, ${code}): ${error.message}`);
      continue;
    }

    const result = (data ?? {}) as { issued?: unknown; expiresAt?: unknown };
    if (result.issued) given += 1;
    else already += 1;

    if (!notify) continue;
    if (refused.has(email)) {
      notEmailed += 1;
      continue;
    }

    const person = byEmail.get(email);
    const sent = await sendPrivateCodeMail({
      to: email,
      locale: person?.locale === "ar" ? "ar" : "en",
      firstName: person?.name?.trim().split(/\s+/)[0] ?? null,
      code,
      terms: {
        kind: discount.kind === "FIXED" ? "FIXED" : "PERCENTAGE",
        value: Number(discount.value),
        minimumOrderInCents: Number(discount.minimumOrderInCents ?? 0),
        appliesToAll: discount.appliesTo === "ALL",
      },
      expiresAt: typeof result.expiresAt === "string" ? result.expiresAt : null,
      note,
    });
    if (sent) emailed += 1;
    else notEmailed += 1;

    // Resend allows a few requests a second; a batch must not trip it.
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  console.info(
    `[admin] ${actor.email} gave ${code}: ${given} new, ${already} already held, ${emailed} emailed, ${notEmailed} not emailed, ${failed.length} refused`,
  );

  const parts = [
    given > 0 ? `${code} given to ${given} ${given === 1 ? "person" : "people"}` : null,
    already > 0 ? `${already} already had it` : null,
    notify ? `${emailed} letter${emailed === 1 ? "" : "s"} sent` : "no letters sent",
    notEmailed > 0 ? `${notEmailed} not emailed (unsubscribed, bounced, or the letter failed)` : null,
  ].filter(Boolean);

  if (failed.length > 0) {
    return {
      ok: false,
      message: `${parts.join(" · ")}. Refused for ${failed.length}: ${failed.join(", ")}.`,
    };
  }

  return { ok: true, slug: code, message: `${parts.join(" · ")}.` };
}
