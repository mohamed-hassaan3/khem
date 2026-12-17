import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { localizePath, type Locale } from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";

/**
 * The "Complete your order" link in the payment-not-completed letter
 * (prompts/payment-and-bag-reminders.md, decision 4).
 *
 * The bag lives in one browser's `localStorage`; the letter is often opened on
 * another device. The link carries the order number, the moment it was issued
 * and an HMAC over both, so `/cart` can ask the server to put that order's
 * bottles back in the bag — and nobody can do the same for an order number they
 * merely guessed.
 *
 * No prices, names or quantities travel in the URL. The server reads them from
 * the order at the moment the link is opened.
 *
 * Without `ORDER_RESTORE_SECRET` no link is issued and the letter points at
 * `/cart` instead: a missing secret must never mean an unsigned link.
 */

/** How long a link stays good. A week covers a letter read late, not a year. */
export const RESTORE_LINK_TTL_SECONDS = 7 * 24 * 60 * 60;

function secret(): string | null {
  const value = process.env.ORDER_RESTORE_SECRET?.trim();
  return value && value.length >= 32 ? value : null;
}

/**
 * What a link restores. Part of the signed message, so a signature made for an
 * order can never be replayed as a bag link or the other way round.
 *
 *  - `order` — an unpaid order, by order number (payment-not-completed letter);
 *  - `bag`   — a signed-in customer's saved bag, by its random `"SavedBag".id`
 *              (bag-reminder letter). The Clerk id never travels in a link.
 */
export type RestoreKind = "order" | "bag";

const PARAM: Record<RestoreKind, string> = { order: "restore", bag: "bag" };

function signature(key: string, kind: RestoreKind, ref: string, issuedAt: number): string {
  return createHmac("sha256", key)
    .update(`restore-${kind}:${ref}:${issuedAt}`)
    .digest("base64url");
}

function restoreHref(
  kind: RestoreKind,
  ref: string,
  locale: Locale,
  now: number,
): string | null {
  const key = secret();
  if (!key) return null;

  const issuedAt = Math.floor(now / 1000);
  const params = new URLSearchParams({
    [PARAM[kind]]: ref,
    t: String(issuedAt),
    sig: signature(key, kind, ref, issuedAt),
  });

  return `${SITE_URL}${localizePath(locale, "/cart")}?${params.toString()}`;
}

/**
 * The absolute link for the payment-not-completed letter, or `null` when no
 * secret is configured. `now` is injectable for tests; callers pass nothing.
 */
export function restoreOrderHref(
  orderNumber: string,
  locale: Locale,
  now: number = Date.now(),
): string | null {
  return restoreHref("order", orderNumber, locale, now);
}

/** The same, for a saved bag (the bag-reminder letter). */
export function restoreBagHref(
  bagId: string,
  locale: Locale,
  now: number = Date.now(),
): string | null {
  return restoreHref("bag", bagId, locale, now);
}

/**
 * Check a link's parts. Constant-time on the signature, and refuses a link from
 * the future as firmly as one that has expired.
 */
export function verifyRestoreLink(
  kind: RestoreKind,
  ref: string,
  issuedAt: number,
  sig: string,
  now: number = Date.now(),
): boolean {
  const key = secret();
  if (!key) return false;

  const age = Math.floor(now / 1000) - issuedAt;
  if (!Number.isSafeInteger(issuedAt) || age < -300 || age > RESTORE_LINK_TTL_SECONDS) {
    return false;
  }

  const expected = Buffer.from(signature(key, kind, ref, issuedAt));
  const provided = Buffer.from(sig);

  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
