"use server";

import { z } from "zod";

import { clientKey, isRateLimited } from "@/src/lib/email/rate-limit";
import { verifyRestoreLink } from "@/src/lib/orders/restore-link";
import { getRestorableOrder, type RestorableOrder } from "@/src/services/orders";

/**
 * Put an unpaid order's bottles back in the bag, from the link in the
 * payment-not-completed letter (prompts/payment-and-bag-reminders.md).
 *
 * Public by nature — the person opening the link may be signed out, on a phone
 * that has never seen the shop — so the signature is the whole of the
 * permission. The action only reads, returns ids and quantities, and leaves the
 * merging to the browser, which owns the bag.
 *
 * Every refusal is the same `"expired"`: telling a stranger which of their
 * guesses named a real order would turn the link into an order-number oracle.
 */

const inputSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .regex(/^(KHEM|TEST)-\d{4}-\d{4,}$/),
  issuedAt: z.coerce.number().int().positive(),
  sig: z.string().trim().regex(/^[A-Za-z0-9_-]{20,100}$/),
});

/** Restores per client per window. A person opens this once; a script would not. */
const LIMIT = { limit: 10, windowMs: 10 * 60 * 1_000 };

export type RestoreOrderResult =
  | ({ ok: true; orderNumber: string } & Omit<RestorableOrder, "restorable">)
  | { ok: false; error: "expired" | "unavailable" };

export async function restoreOrderToBag(input: unknown): Promise<RestoreOrderResult> {
  if (isRateLimited("restore-bag", await clientKey(), LIMIT)) {
    return { ok: false, error: "expired" };
  }

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "expired" };

  const { orderNumber, issuedAt, sig } = parsed.data;
  if (!verifyRestoreLink(orderNumber, issuedAt, sig)) {
    return { ok: false, error: "expired" };
  }

  const order = await getRestorableOrder(orderNumber);
  if (order === null) return { ok: false, error: "unavailable" };
  if (!order.restorable) return { ok: false, error: "expired" };

  return {
    ok: true,
    orderNumber,
    lines: order.lines,
    gifts: order.gifts,
    dropped: order.dropped,
  };
}
