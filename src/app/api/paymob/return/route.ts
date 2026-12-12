/**
 * Where Paymob sends the customer back after its hosted checkout — and an
 * immediate, short redirect onward to `/checkout/confirmed`.
 *
 * ## Why this hop exists (fixed 2026-12-12)
 *
 * Paymob returns the customer to the intention's `redirection_url` with ~35
 * transaction fields appended (amounts, flags, card type, its HMAC…), a URL of
 * 2 KB and more. Landing that straight on the confirmation page broke it:
 * `src/proxy.ts` echoes the full URL in its rewrite header, Clerk adds its
 * session cookies for a signed-in visitor, and the response headers outgrew
 * nginx's proxy buffer — Cloudflare showed 502 "Host Error".
 *
 * This route is under `/api`, which the proxy and Clerk skip, so nothing echoes
 * the long URL. It keeps only what the page needs — the order number, the
 * language, and Paymob's `success` flag — and redirects with a short URL. The
 * rest is dropped, which also keeps Paymob's transaction fields out of browser
 * history and access logs.
 *
 * ## Finding the order (fixed again 2026-12-12)
 *
 * Paymob appends its **own** `order` field (its numeric order id) to the return
 * URL, which overwrote our `?order=KHEM-…`, so the first version of this hop saw
 * a number it did not recognise and sent the customer home. The order is now
 * found from `merchant_order_id` — our `special_reference`, `<order uuid>.<attempt>`,
 * which Paymob always echoes, whichever redirect URL (the intention's or the
 * dashboard's) it used — and read from the database: its number and language.
 * Our own parameter is `ref`, a name Paymob does not use, kept as a fallback.
 *
 * Nothing here is trusted for order state: the redirect is unsigned UX.
 * `success=false` only lets the page stop waiting sooner; whether an order is
 * paid is decided by the HMAC-verified callback (`/api/webhooks/paymob`).
 */

import { NextResponse } from "next/server";

import { localizePath } from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { orderIdFromReference } from "@/src/lib/paymob/outcome";
import { getSupabaseAdmin } from "@/src/lib/supabase";

export const dynamic = "force-dynamic";

/** `KHEM-2026-1043` — the format `place_order()` writes. */
const ORDER_NUMBER = /^KHEM-\d{4}-\d{1,10}$/;

interface ReturnTarget {
  orderNumber: string;
  locale: "en" | "ar";
}

/** The order behind Paymob's `merchant_order_id`, or null. A uuid is not guessable. */
async function orderFromReference(reference: string | null): Promise<ReturnTarget | null> {
  const orderId = orderIdFromReference(reference);
  const supabase = getSupabaseAdmin();
  if (!orderId || !supabase) return null;

  const { data, error } = await supabase
    .from("Order")
    .select("orderNumber, locale")
    .eq("id", orderId)
    .maybeSingle();
  if (error) {
    console.error(`[paymob] return lookup failed: ${error.message}`);
    return null;
  }
  const row = data as { orderNumber: string; locale: string | null } | null;
  if (!row || !ORDER_NUMBER.test(row.orderNumber)) return null;
  return { orderNumber: row.orderNumber, locale: row.locale === "ar" ? "ar" : "en" };
}

export async function GET(request: Request): Promise<NextResponse> {
  const params = new URL(request.url).searchParams;
  const langParam = params.get("lang") === "ar" ? "ar" : "en";

  // 1. Paymob's echo of our reference; 2. our own `ref`; 3. a pre-fix `order`
  //    that survived (Paymob's own `order` is numeric and fails the pattern).
  let target = await orderFromReference(params.get("merchant_order_id"));
  if (!target) {
    const fallback = [params.get("ref"), ...params.getAll("order")].find(
      (value): value is string => typeof value === "string" && ORDER_NUMBER.test(value),
    );
    if (fallback) target = { orderNumber: fallback, locale: langParam };
  }

  // An unknown or malformed order goes to the shop, never to a URL built from
  // input we did not recognise.
  if (!target) {
    console.warn("[paymob] return without a recognisable order; sent home.");
    return NextResponse.redirect(`${SITE_URL}${localizePath(langParam, "/")}`, 303);
  }

  const url = new URL(`${SITE_URL}${localizePath(target.locale, "/checkout/confirmed")}`);
  url.searchParams.set("order", target.orderNumber);
  if (params.get("success") === "false") url.searchParams.set("success", "false");

  const response = NextResponse.redirect(url.toString(), 303);
  // The incoming URL carried Paymob's transaction fields; never cache or forward it.
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
