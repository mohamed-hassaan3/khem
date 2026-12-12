import { merchantFeedXml } from "@/src/lib/merchant/rss";
import { getMerchantProducts } from "@/src/services/merchant-feed";

/**
 * `/feeds/google-merchant.xml` — the product feed Google Merchant Center
 * downloads on its scheduled fetch (prompts/google-merchant-feed.md, D1).
 *
 * Built from Supabase on **every request**: no ISR window, no on-demand
 * revalidation to forget. A price, stock, photograph, promotion or
 * "Hide from Google Shopping" change in the admin is in the next fetch.
 *
 * At the root of `app/`, like `sitemap.ts`: `src/proxy.ts` excludes `.xml`
 * from its matcher, so the request is never rewritten into `/[locale]`.
 *
 * `no-store` so neither Cloudflare nor nginx can answer a fetch with an older
 * copy. A failed read is a **503** — never an empty 200, which Merchant Center
 * would read as "the shop has no products" and delete them all; on a 503 it
 * keeps the last good fetch and retries.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const products = await getMerchantProducts();

    return new Response(merchantFeedXml(products), {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (cause) {
    // The provider's message only — never row contents.
    console.error(
      "[merchant-feed] unavailable:",
      cause instanceof Error ? cause.message : "unknown error",
    );

    return new Response("Feed temporarily unavailable.\n", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "Retry-After": "3600",
      },
    });
  }
}
