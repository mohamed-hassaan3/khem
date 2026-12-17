import { ARABIC_INTL_LOCALE } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { DELIVERY_MAX_DAYS } from "@/src/lib/merchant/policy";
import { SHOP_TIME_ZONE } from "@/src/lib/shop-time";

/**
 * "Expected by Saturday, 19 December" (prompts/email-redesign.md, decision 5).
 *
 * The order date plus `DELIVERY_MAX_DAYS` — the same promise the product page
 * and Google are given — on the house's clock, in the reader's language.
 *
 * `null` when that day has already passed: a letter must never promise a date
 * in the past. The caller then says "arriving shortly" instead.
 */
export function expectedDelivery(
  placedAt: string,
  locale: Locale,
  now: number = Date.now(),
): string | null {
  const placed = Date.parse(placedAt);
  if (Number.isNaN(placed)) return null;

  const due = new Date(placed + DELIVERY_MAX_DAYS * 24 * 60 * 60 * 1000);

  // Compare calendar days on the house clock, not instants: a parcel due
  // "Saturday" is still due all of Saturday.
  const day = (instant: number | Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TIME_ZONE }).format(instant);
  if (day(due) < day(now)) return null;

  return new Intl.DateTimeFormat(locale === "ar" ? ARABIC_INTL_LOCALE : "en-GB", {
    timeZone: SHOP_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(due);
}

/** "16 December" — the day a payment or refund was recorded. */
export function shortDate(iso: string, locale: Locale): string {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? ARABIC_INTL_LOCALE : "en-GB", {
    timeZone: SHOP_TIME_ZONE,
    day: "numeric",
    month: "long",
  }).format(instant);
}

/**
 * "Thursday, 17 December" — when an enquiry can expect its reply: 24 hours on,
 * moved to Sunday if that lands on a Friday or Saturday. Matches the promise on
 * the contact page ("within 24 hours, Sunday to Thursday").
 */
export function replyBy(locale: Locale, now: number = Date.now()): string {
  let due = now + 24 * 60 * 60 * 1000;
  const weekday = (instant: number) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: SHOP_TIME_ZONE, weekday: "short" }).format(instant);
  while (weekday(due) === "Fri" || weekday(due) === "Sat") due += 24 * 60 * 60 * 1000;

  return new Intl.DateTimeFormat(locale === "ar" ? ARABIC_INTL_LOCALE : "en-GB", {
    timeZone: SHOP_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(due);
}
