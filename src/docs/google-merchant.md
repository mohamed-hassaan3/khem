# Google Merchant Center — feed, product markup, runbook

Design and decisions: `prompts/google-merchant-feed.md`.

## The feed

**URL:** `https://khemperfumes.com/feeds/google-merchant.xml` (RSS 2.0, `g:` namespace).

- It is built from Supabase on **every request** (`force-dynamic`, `Cache-Control: no-store`).
  An admin change to a price, stock, photograph, promotion or the "Hide from Google Shopping"
  toggle shows at Merchant Center's next fetch. No deploy and no revalidation are involved.
- **Scope:** every product with a detail page. A product is left out when any of these is true:
  - it is archived or soft-deleted;
  - it has `excludeFromShopping`;
  - its price is 0;
  - it has no stored photograph.

  Out-of-stock products stay in, as `out_of_stock`.
- A failed read answers **503 + `Retry-After`**, never an empty feed. Merchant Center keeps the
  last good fetch.
- With `KHEM_PRELAUNCH=true` it answers a valid feed with no items.
- Code:
  - `src/app/feeds/google-merchant.xml/route.ts` (route);
  - `src/services/merchant-feed.ts` (reads);
  - `src/lib/merchant/product.ts` (attributes);
  - `src/lib/merchant/rss.ts` (XML).

## Why the feed and the pages cannot disagree

Google updates price and stock between fetches by crawling the product pages, and disapproves
a product on any mismatch. The feed and `productGraph()` (the page JSON-LD) both take price,
sale price, availability and shipping from **one** function, `offerFacts()` in
`src/lib/merchant/offer.ts`. That function uses the helpers the buy block and the checkout use.
`scripts/merchant-feed.test.ts` asserts the parity.

Google's crawlers (`isGoogleCrawler()` in `src/lib/currency.ts`) are always shown **EGP**, not
the geo-converted display currency. A US crawl would otherwise see USD and flag a price mismatch.

## Policy facts stated in code

`src/lib/merchant/policy.ts` holds four facts:
- returns within 14 days;
- EGP 80 return shipping for a change of mind;
- defective items are returned free;
- discovery sets are final sale.

It also holds the delivery time: within 3 days. The page prints these on the product page. The
delivery fee and the free minimum are the stored `"DeliverySetting"` row.

⚠ If any of these changes, update **all** of the following together:
- `policy.ts`;
- the Returns & Exchanges page (admin → legal documents);
- the dictionaries (`product.trust.returns`, `product.deliveryTime`);
- Merchant Center's shipping and return settings.

Google trusts Merchant Center over page markup.

## Ratings and reviews

- `aggregateRating` = the visible rating summary (all published ratings, guests included).
- `review` = up to 10 newest published comments with a rating, text **and** a real author name
  (signed-in customers).
- Hide any test or staff rating in the admin; that is the only thing that keeps the stars honest.

## Setup and checks (owner)

1. Apply `supabase/sql/0092_merchant_feed.sql` in the SQL Editor **before** deploying. Until
   then the feed answers 503. It also sets every body and hair mist's concentration to Parfum.
2. Merchant Center → Products → Add products from a file → Scheduled fetch:
   - **URL:** the feed URL above;
   - **Schedule:** daily;
   - **Target:** Egypt, English, EGP.

   Then click **Fetch now**.
3. Merchant Center settings must match the site:
   - **Shipping:**
     - the stored fee below the free minimum — EGP 80 below EGP 1,000 as of 2026-12-12
       (admin → delivery settings; the markup follows that row, Merchant Center does not);
     - free at or above EGP 1,000;
     - delivery 1–3 days.
   - **Returns:**
     - 14 days;
     - customer pays EGP 80 for a change of mind;
     - free for damaged or wrong items;
     - discovery sets not returnable.
4. Merchant Center → Settings → **Automatic item updates**: on, for price and availability.
5. Rich Results Test, on a few product URLs: "Product snippets" and "Merchant listings" valid.

## Adding a Merchant API push later

Map `MerchantProduct` (`src/lib/merchant/product.ts`) to the API's `ProductInput` in a new
`src/lib/merchant/api.ts`. Call it from the existing hooks: `revalidateProduct()`,
`revalidatePromotions()` and the inventory actions. The feed stays as the daily full sync.
