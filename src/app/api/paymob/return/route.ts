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
 * Nothing here is trusted for order state: the redirect is unsigned UX.
 * `success=false` only lets the page stop waiting sooner; whether an order is
 * paid is decided by the HMAC-verified callback (`/api/webhooks/paymob`).
 */

import { NextResponse } from "next/server";

import { localizePath } from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";

export const dynamic = "force-dynamic";

/** `KHEM-2026-1043` — the format `place_order()` writes. */
const ORDER_NUMBER = /^KHEM-\d{4}-\d{1,10}$/;

export function GET(request: Request): NextResponse {
  const params = new URL(request.url).searchParams;

  const order = params.get("order") ?? "";
  const locale = params.get("lang") === "ar" ? "ar" : "en";

  // An unknown or malformed order goes to the shop, never to a URL built from
  // input we did not recognise.
  if (!ORDER_NUMBER.test(order)) {
    return NextResponse.redirect(`${SITE_URL}${localizePath(locale, "/")}`, 303);
  }

  const target = new URL(`${SITE_URL}${localizePath(locale, "/checkout/confirmed")}`);
  target.searchParams.set("order", order);
  if (params.get("success") === "false") target.searchParams.set("success", "false");

  const response = NextResponse.redirect(target.toString(), 303);
  // The incoming URL carried Paymob's transaction fields; never cache or forward it.
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
