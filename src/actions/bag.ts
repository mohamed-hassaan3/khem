"use server";

import { z } from "zod";

import { getUserId } from "@/src/lib/auth";
import { MAX_QUANTITY_PER_LINE } from "@/src/lib/cart";
import { clientKey, isRateLimited } from "@/src/lib/email/rate-limit";
import { MAX_GIFT_CARDS, isStoredGiftCard, type GiftCard } from "@/src/lib/gift";
import { isLocale } from "@/src/lib/i18n/config";
import { verifyRestoreLink } from "@/src/lib/orders/restore-link";
import { MAX_STORED_ENTRIES } from "@/src/lib/storage";
import { getRestorableOrder } from "@/src/services/orders";
import { getRestorableBag, saveBagFor } from "@/src/services/saved-bags";

/**
 * The bag, on the server (prompts/payment-and-bag-reminders.md).
 *
 * Two jobs:
 *
 *  - **`saveBag`** keeps a copy of a signed-in customer's bag, so the house can
 *    send one reminder if it is left for a day. The owner comes from the
 *    session, never from the input. Guests are ignored.
 *  - **`restoreToBag`** answers the signed links in the payment-not-completed
 *    and bag-reminder letters with the bottles to put back. Public by nature —
 *    the reader may be signed out, on a phone that never saw the bag — so the
 *    signature is the whole of the permission. Every refusal is the same
 *    `"expired"`, so the link cannot be used to probe order numbers.
 *
 * Neither ever changes the bag itself: the browser owns it and merges.
 */

// ── Saving ────────────────────────────────────────────────────

const lineSchema = z.object({
  productId: z.string().min(1).max(128),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_LINE),
});

const saveSchema = z.object({
  lines: z.array(lineSchema).max(MAX_STORED_ENTRIES),
  gifts: z.array(z.unknown()).max(MAX_GIFT_CARDS),
  locale: z.string().refine(isLocale),
});

/** A save per change, debounced in the browser. This bounds a runaway tab. */
const SAVE_LIMIT = { limit: 60, windowMs: 10 * 60 * 1_000 };

export async function saveBag(input: unknown): Promise<void> {
  const clerkUserId = await getUserId();
  if (!clerkUserId) return;

  if (isRateLimited("save-bag", clerkUserId, SAVE_LIMIT)) return;

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success || !isLocale(parsed.data.locale)) return;

  const gifts = parsed.data.gifts.filter((gift): gift is GiftCard => isStoredGiftCard(gift));

  await saveBagFor(clerkUserId, parsed.data.lines, gifts, parsed.data.locale);
}

// ── Restoring ─────────────────────────────────────────────────

const restoreSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("order"),
    ref: z.string().trim().regex(/^(KHEM|TEST)-\d{4}-\d{4,}$/),
    issuedAt: z.coerce.number().int().positive(),
    sig: z.string().trim().regex(/^[A-Za-z0-9_-]{20,100}$/),
  }),
  z.object({
    kind: z.literal("bag"),
    ref: z.string().trim().uuid(),
    issuedAt: z.coerce.number().int().positive(),
    sig: z.string().trim().regex(/^[A-Za-z0-9_-]{20,100}$/),
  }),
]);

/** Restores per client per window. A person opens this once; a script would not. */
const RESTORE_LIMIT = { limit: 10, windowMs: 10 * 60 * 1_000 };

export type RestoreToBagResult =
  | {
      ok: true;
      /** The order number, for the notice. `null` for a saved bag. */
      orderNumber: string | null;
      lines: { productId: string; quantity: number; maxQuantity: number }[];
      gifts: { productId: string; recipient: string; message: string }[];
      dropped: number;
    }
  | { ok: false; error: "expired" | "unavailable" };

export async function restoreToBag(input: unknown): Promise<RestoreToBagResult> {
  if (isRateLimited("restore-bag", await clientKey(), RESTORE_LIMIT)) {
    return { ok: false, error: "expired" };
  }

  const parsed = restoreSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "expired" };

  const { kind, ref, issuedAt, sig } = parsed.data;
  if (!verifyRestoreLink(kind, ref, issuedAt, sig)) {
    return { ok: false, error: "expired" };
  }

  if (kind === "order") {
    const order = await getRestorableOrder(ref);
    if (order === null) return { ok: false, error: "unavailable" };
    if (!order.restorable) return { ok: false, error: "expired" };
    return { ok: true, orderNumber: ref, lines: order.lines, gifts: order.gifts, dropped: order.dropped };
  }

  const bag = await getRestorableBag(ref);
  if (bag === null) return { ok: false, error: "expired" };
  return { ok: true, orderNumber: null, lines: bag.lines, gifts: bag.gifts, dropped: bag.dropped };
}
