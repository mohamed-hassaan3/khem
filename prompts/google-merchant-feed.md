# Google Merchant Center feed, merchant-listing structured data, brand clarity

## Goal

1. A **product feed URL** Merchant Center fetches daily (scheduled fetch), built
   live from Supabase on every request: every sellable product, every attribute
   Google requires or recommends for Egypt / EGP, prices and stock identical to
   the site, no archived, deleted or excluded rows. An admin edit shows at the
   next fetch with no redeploy.
2. **Product structured data that agrees with the feed** field for field (price,
   sale price, availability, identifiers, images, shipping, returns), so
   Google's page-based automatic item updates never contradict it.
3. **Ratings and reviews**: emit them where they are real and visible, and
   explain where they are not.
4. **Brand clarity**: Google should understand "KHEM Perfumes" at
   khemperfumes.com, a different business from "KHAM" (shopkham.com).
5. **`/ar`**: correct structured data that does not conflict with `/en`. The
   feed is English only.
6. Built so a **Merchant API push** can be added later without redoing any of it.

## Skills read

- `AGENTS.md` (the whole file).
- `.agents/skills/supabase/SKILL.md`, for the migration (RLS unchanged, PostgREST reload).
- No Clerk or AI SDK work. The hook-suggested `investigation-mode` /
  `agent-browser-verify` skills don't apply: there's nothing to debug and no
  dev server to verify yet.

## Existing code inspected

| File | What it settled |
| :-- | :-- |
| `src/lib/structured-data.ts`, `src/lib/json-ld.ts` | `productGraph()` emits Product + Offer + BreadcrumbList. `price` is always `priceInCents` (the **list** price). No `shippingDetails`, no return policy, no `gtin`/`mpn`. `brand` is only `{ "@id": "#organization" }`, which points at a node in a *different* script block (the layout's). `jsonLdHtml()` escapes `<`. |
| **Uncommitted** working-tree diff from `prompts/seo-ai-search.md` (15 files) | Already adds `aggregateRating` (D2, approved), Organization `address` + `contactPoint`, and shelf canonicals. It is **not committed and not deployed**. This task edits the same files, so it builds on top of that diff (see Decision 0). |
| `src/app/[locale]/{perfume,ritual,set}/[slug]/page.tsx` | All three call `productGraph()` with `rating`. ISR 900 s, plus on-demand revalidation. |
| `src/services/products.ts`, `src/schemas/db/catalog.ts` | Detail-page scope = kinds `FRAGRANCE` / `BODY` / `DISCOVERY` / `GIFT`, `isArchived = false`, `deletedAt is null` (RLS enforces the same). `inventory` = `inventoryOnline`. `PLACEHOLDER_IMAGE` is an **Unsplash stock photo** that a product with no images falls back to. |
| `src/lib/pricing.ts`, `src/services/marketing.ts`, `0035_marketing.sql` | `active_product_promotions` gives one promotion per slug (`priceInCents`, `listPriceInCents`, `endsAt`). `unitPriceInCents()` is what the page shows and `place_order()` charges. |
| `src/app/api/cron/promotion-boundaries/route.ts` | Pages already re-render when a promotion starts or lapses. |
| `src/lib/currency.ts`, `src/proxy.ts`, `src/providers/currency-provider.tsx`, `ProductPurchase.tsx` | Server HTML is EGP. After hydration, a visitor with no cookie gets a geo or timezone currency. **Googlebot (US IP, `en-US`, US timezone) is shown USD** (e.g. "$30.50") with no EGP figure beside it. |
| `src/services/delivery.ts`, `src/lib/cart.ts` | Stored `DeliverySetting` (ONLINE): fee EGP 90, free from EGP 1,400. `shippingInCents(subtotal, terms)` is the checkout's rule. |
| Live `/return-exchange`, `/terms-conditions` | 14 days from delivery. Unopened and sealed only. Samples and **discovery sets are final sale**. Return on a **prepaid label the house issues**. Change-of-mind: original shipping not refunded. Refund within 14 days of receipt. No delivery-time figure is published anywhere ("estimates in business days" only). The seed file still says 7 days but is stale; live is consistent. |
| `src/services/comments.ts`, `src/actions/comments.ts`, `0005`/`0018` SQL, `ProductComments.tsx` | Anyone can rate, signed in or not. Comments publish immediately (`is_published default true`) and the admin can hide them. Up to 50 published comments are **all server-rendered**. Guests have `author_name = null` and are shown as "Guest". |
| `src/app/[locale]/layout.tsx`, `src/lib/i18n/metadata.ts`, `dictionaries/ar.ts` | EN titles: `%s \| KHEM Perfumes`. AR titles: `%s \| عطور كيم`, but the AR home title, logo alt, rights line and several descriptions spell it `كِيم`. No Latin "KHEM" in any AR title. `og:site_name` is "KHEM Perfumes" on both. Organization `logo` is `/opengraph-image.png` (1200×652 banner). A real mark exists at `/logo/logo-transparent.webp` (512×598). No "KHAM" typo anywhere in the repo. |
| Live sitemap | 28 sellable URLs: 14 `/perfume`, 8 `/ritual` (4 body mists, 4 hair mists), 6 `/set`. Seed row `sphinx` (SKU `sphinx-box`, no images, no type) is not live. |
| Repo-wide search | **No GTIN / barcode / MPN column** and **no "test product" flag** exist. |
| `src/proxy.ts` matcher | Excludes `.xml`, so a root-level `*.xml` route is never locale-rewritten. |

## Decisions and assumptions (defaults; the owner can overrule any)

**D0. Branching.** This builds on the uncommitted `seo-ai-search` diff. Before
starting: commit that diff by explicit paths onto its own branch `feat/seo-ai-search`
from `main`, after the owner OKs it. Then branch `feat/google-merchant` from it.
Nothing goes on `feat/paymob`.

**D1. Feed format and URL.** RSS 2.0 with the `g:` namespace at
**`https://khemperfumes.com/feeds/google-merchant.xml`**. It is a route handler at
`src/app/feeds/google-merchant.xml/route.ts` with `dynamic = "force-dynamic"`, so
each fetch reads Supabase live and no revalidation is needed. Headers:
`Content-Type: application/xml; charset=utf-8` and `Cache-Control: no-store`, so
Cloudflare and nginx never serve a stale copy. It uses the publishable key, so
RLS applies, plus explicit filters. The feed is public, since every value in it
is already on the public pages. A DB failure returns **503 with `Retry-After`**,
never an empty 200: an empty feed would make Merchant Center delete every
product. While `KHEM_PRELAUNCH` is on, the feed returns a valid feed with zero
items, because the product pages redirect then.

**D2. What "sellable" means (feed scope).** A product is in the feed when all of these are true:
- its collection kind has a detail page (`hasDetailPage()`, the same scope as the sitemap);
- it is not archived and not soft-deleted;
- `priceInCents > 0`;
- it has at least one stored image (it never falls back to `PLACEHOLDER_IMAGE`);
- it is not excluded by D3.

Out-of-stock products **stay in** with `out_of_stock`. Google's guidance is to
keep them rather than drop and re-add them.

**D3. Test / excluded products: one new column.** There is no way today to mark
a product as a test. Migration `0092_merchant_feed.sql` adds
`"Product"."excludeFromShopping" boolean not null default false`. It removes the
product from the feed **and** from the Offer markup's Merchant eligibility. The
page itself is unchanged. The admin product form gets a checkbox, "Hide from
Google Shopping". *Alternative:* treat "archived" as the only test signal and
skip the migration.

**D4. Identifiers.**
- `g:id` = `"Product".id`. It is stable even when a SKU is renamed, and Merchant Center history is keyed on it.
- `g:brand` and JSON-LD `brand` = **"KHEM"**, as printed on the packaging. The Organization stays "KHEM Perfumes".
- `g:mpn` = SKU. KHEM is the manufacturer, so its SKU is truthfully its part number. `g:identifier_exists` = `yes` with brand + MPN.
- `g:gtin` is emitted **only** if the owner confirms registered GS1 barcodes. In that case the migration also adds a nullable, check-digit-validated `"Product".gtin` text column and an admin field. Otherwise no GTIN column is added. **Owner question Q1.**

**D5. One shared "offer facts" function so the feed and the page cannot disagree.**
A new pure module, `src/lib/merchant/offer.ts`, exports
`offerFacts(product, deliveryTerms)` →
`{ priceInCents, listPriceInCents, onSale, saleEndsAt, availability, shippingInCents }`.
- Price comes from `unitPriceInCents()` / `listPriceInCents()`.
- Availability comes from `inventory > 0`.
- Shipping comes from `shippingInCents(unitPrice, terms)`: the checkout's own rule for a one-unit bag.

`productGraph()` and the feed both call it. This is the core guarantee.

**D6. Prices.**
- *Feed:* `g:price` = list price (e.g. `1470.00 EGP`). When a promotion is active, `g:sale_price` = promoted price and `g:sale_price_effective_date` = `<startsAt>/<endsAt>` ISO-8601. `startsAt` is read with the public key from `promotions` (its policy already exposes active rows); an open-ended promotion gets no effective date. Future promotions are never pre-announced, because the RLS deliberately hides them.
- *JSON-LD:* `offers.price` = what the page charges (promoted when on sale). When on sale, also add `priceSpecification` with a `StrikethroughPrice` = list price, and `priceValidUntil` = promotion `endsAt` (a real date). This **fixes a live bug**: during a promotion the markup states the list price while the page shows the sale price.

**D7. Display currency for Google's crawlers.** Requests whose User-Agent is a
Google crawler (`Googlebot`, `Storebot-Google`, `Google-InspectionTool`,
`AdsBot-Google`, `GoogleOther`) get the base currency (EGP):
- the proxy writes no geo currency cookie for them;
- `detectCurrencyFromBrowser()` returns `BASE_CURRENCY` for them.

This is exactly what a shopper in Egypt, the only country of sale, sees, and
what the server HTML already says. It is not different content. It removes the
USD figure that would otherwise trigger Merchant Center's price-mismatch
disapproval. Human visitors are unaffected. *Alternative:* show EGP to
everyone, which is a product change and not recommended here.

**D8. Shipping in structured data.** Each Offer gets `shippingDetails`
(`OfferShippingDetails`):
- `shippingRate` = `offerFacts().shippingInCents` in EGP;
- `shippingDestination` = `DefinedRegion { addressCountry: "EG" }`.

No `deliveryTime`, because the house publishes none. **Owner question Q3** can
add one. The feed carries **no `g:shipping`**: the account-level shipping
settings already configured in Merchant Center apply. The owner confirms they
say EGP 90, free from EGP 1,400 (manual step).

**D9. Returns in structured data.** New constants in `src/lib/merchant/policy.ts`,
transcribed from the live `/return-exchange` page, with a ⚠ "keep in step with
the policy page and Merchant Center" note (the same precedent as `HOUSE_ADDRESS`):
- `MerchantReturnPolicy` with `applicableCountry: "EG"`,
  `returnPolicyCategory: MerchantReturnFiniteReturnWindow`,
  `merchantReturnDays: 14`, `returnMethod: ReturnByMail`,
  `returnFees: FreeReturn` (the house issues the prepaid label), and
  `merchantReturnLink: /return-exchange`.
- Discovery sets (kind `DISCOVERY`) get `MerchantReturnNotPermitted` with the
  same link, because they are final sale.

It is stated per Offer, which is Google's documented placement, so the two
categories can differ. **Owner question Q2** confirms `FreeReturn` and that the
Merchant Center return policy says 14 days.

**D10. Ratings and reviews: yes, both, with honest limits.**
- `aggregateRating`: keep D2 from `seo-ai-search` exactly as built. It is the visible `<RatingSummary>` numbers and appears only when the count is > 0. Google accepts first-party product ratings collected on the site that are visible on the page. Purchase verification is not required.
- `review`: **add** up to the 10 most recent published comments that have **both** a rating and a real author name (signed-in customers), with `author: Person{name}`, `reviewRating`, `datePublished` and `reviewBody`. All of these are already server-rendered, so they match what the reader sees. Guest ratings ("Guest" is not a name) count in the aggregate but are not emitted as individual reviews.
- Not done: Merchant Center's separate **Product Ratings** programme. It needs a reviews feed and a volume of reviews the shop doesn't have yet.
- ⚠ Honesty condition, **owner question Q4**: this is only legitimate if no rating was written by the house, staff, friends, or as a test. If any were, the admin hides them first. Anonymous one-click rating is also open to abuse, so it stays admin-moderated as today.

**D11. Feed content attributes.**
- `g:title`: `KHEM <Name> <Type> <Volume>`. Examples: "KHEM Kyphi Eau de Parfum 100 ml", "KHEM Onyx Night Body Mist 100 ml", "KHEM The Initiation Set Discovery Set". The type comes from the English concentration / product-type dictionary labels; volume only when `volumeMl` is set. An all-caps stored name is title-cased **in the feed only** (Google flags all-caps titles), and the page and JSON-LD keep the stored name. ≤150 chars.
- `g:description`: the English description, as plain text (≤5000).
- `g:link`: the English canonical, from `productHref()`.
- `g:image_link`: the primary image, then `g:additional_image_link`: the rest in gallery order (≤10). The URLs are the Cloudinary URLs the page uses.
- `g:availability`: `in_stock` / `out_of_stock`.
- `g:condition`: `new`.
- `g:product_type`: `Category > Collection`, in English, from stored rows.
- `g:google_product_category`: from product type: perfume, body mist and sets → `Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne`; hair mist → `Health & Beauty > Personal Care > Hair Care`. Verify both paths against Google's published taxonomy file before coding.
- `g:product_detail`: Concentration, Volume, Top / Heart / Base notes, and a set's Contents, only when stored.
- Not used:
  - `is_bundle`, `gender`, `age_group`, `unit_pricing_*`: not required for Egypt or this category, and filling them would mean guessing.
  - `g:shipping`: D8.

**D12. Merchant API seam (built now, push later).**
- `src/lib/merchant/product.ts` (pure) builds a channel-agnostic `MerchantProduct` from a row + promotion + terms.
- `src/lib/merchant/rss.ts` serialises it to XML, escaping every value.
- `src/services/merchant-feed.ts` (server-only) does the reads.
- A later push adds `src/lib/merchant/api.ts` (`MerchantProduct` → Merchant API `ProductInput`) and calls it from the existing `revalidateProduct()` / `revalidatePromotions()` / inventory hooks. No feed code changes then.

**D13. Brand clarity.**
- Organization:
  - `alternateName: ["KHEM", "عطور كيم"]`;
  - `legalName: "KHEM Fragrance House"`, as published in the Terms;
  - `logo` → the brand mark `/logo/logo-transparent.webp` instead of the OG banner.
- WebSite: `alternateName: ["KHEM", "عطور كيم"]` and `inLanguage: ["en", "ar"]`. Google's site-name system reads these.
- Product JSON-LD: an inline `brand: { "@type": "Brand", "name": "KHEM" }`. It no longer depends on a cross-script `@id`.
- Arabic metadata: one spelling, `كيم`, in titles, descriptions and og titles, and the AR home title gains the Latin name: `عطور كيم KHEM | عطور مصرية فاخرة`. Visible body copy is untouched.
- No code change can tell Google "not KHAM" directly. The owner's off-site steps are in the manual test steps.

**D14. `/ar`.** Same Offer facts, shipping, returns and identifiers as `/en`. The
Arabic description, breadcrumb and review text are fine because each page
describes its own URL (`@id` = the `/ar` URL), and hreflang already pairs them.
Product `name` is the Latin name on both (stored that way). Organization and
WebSite `@id`s are shared and English. The feed lists only `/en` links.

**Accepted lag.** The 0087 trigger will bump `updatedAt` (sitemap lastmod) when
`excludeFromShopping` is toggled. This is harmless and accepted, rather than
editing that trigger.

## Files likely to change

| File | Change |
| :-- | :-- |
| `supabase/sql/0092_merchant_feed.sql` (new) | `excludeFromShopping` (+ `gtin` only if Q1 = yes); verification queries; `notify pgrst, 'reload schema';` |
| `src/lib/merchant/offer.ts`, `product.ts`, `rss.ts`, `policy.ts` (new) | D5, D6, D9, D11, D12 |
| `src/services/merchant-feed.ts` (new) | Feed reads: products + images + collection/category, promotions (+ `startsAt`), delivery terms |
| `src/app/feeds/google-merchant.xml/route.ts` (new) | D1 |
| `src/lib/structured-data.ts` | Offer via `offerFacts()`; sale price; `shippingDetails`; return policy; `mpn`/`gtin`; inline Brand; `review[]`; Organization/WebSite brand fields |
| `src/app/[locale]/{perfume,ritual,set}/[slug]/page.tsx` | Pass delivery terms + review list into `productGraph()` |
| `src/services/comments.ts` | Expose the review subset (reuses the memoised thread read, no second query) |
| `src/proxy.ts`, `src/providers/currency-provider.tsx`, `src/lib/currency.ts` | D7 crawler rule (one shared `isGoogleCrawler(ua)`) |
| `src/schemas/db/catalog.ts`, admin product form/action/schema | `excludeFromShopping` (+ `gtin`) |
| `src/app/[locale]/layout.tsx`, `src/lib/i18n/dictionaries/ar.ts` | D13 |
| `src/docs/google-merchant.md` (new), `AGENTS.md` §6 | Runbook + one table row |

## Implementation requirements

1. **Before coding**, re-read Google's current docs and adjust if anything has
   changed: merchant listing structured data, product snippets, shipping and
   return policy markup, Merchant Center product data specification, and the
   product taxonomy file. Record any deviation in the Outcome.
2. TypeScript strict, zero `any`. Rows are parsed with Zod, never asserted.
   `server-only` on the services. The `merchant/*` libs are pure.
3. Prices are converted only from piastres, to major units with 2 dp. Never a
   display currency.
4. XML is built by one escaping helper (`&<>"'` and control characters stripped).
   Stored text is untrusted input.
5. No invented values. Every absent fact means the attribute is omitted.
6. Feed and page call the same `offerFacts()`. Add a dev assertion script (see
   checks) that compares them for every product.
7. Admin: `requireAdmin()` stays first in the product action. The new field
   goes through the existing product Zod schema. The luxury admin styling
   matches the existing form checkboxes.
8. Prelaunch: the feed honours `KHEM_PRELAUNCH` (D1).

## Security requirements

- The feed exposes only public catalogue fields. No `costInCents`, no
  `inventoryOffline`, no stock counts (only in/out of stock), no admin data.
- Reads use the publishable key under RLS. No service-role key in the feed path.
- The crawler UA rule only *withholds* a cookie and changes a display. It never
  grants anything, so a spoofed UA just sees EGP.
- `jsonLdHtml()` stays the only JSON-LD serialiser.
- The migration adds columns only. No policy changes. Writes stay service-role,
  behind `requireAdmin()`.

## Acceptance criteria

1. `/feeds/google-merchant.xml` returns valid RSS with all 28 live products
   (minus any excluded), each with id, title, description, link, image_link,
   availability, price, brand, mpn, condition, identifier_exists.
2. For every product, the feed price, sale price and availability equal the
   JSON-LD Offer equal the rendered buy block (asserted by script).
3. An admin price, stock, promotion, image or exclude change appears in the next
   feed request with no deploy.
4. Archived, deleted, excluded, imageless and price-0 products are absent.
5. A DB outage returns 503, never an empty feed.
6. Rich Results Test, on a perfume, a body mist, a hair mist, a discovery set
   and a gift set: "Product snippets" and "Merchant listings" valid, with no
   errors and no warnings except any Google lists as optional and we
   deliberately omit (`deliveryTime`, `gtin`).
7. With a `Googlebot` UA and no cookie, the hydrated buy block shows EGP.
8. `/ar/perfume/kyphi` has the same Offer numbers, shipping and returns as
   `/perfume/kyphi`.
9. Organization/WebSite carry the brand fields of D13. AR titles use one spelling.

## Checks to run

- `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- `node scripts/check-merchant-parity.mjs` (new, dev-only). It fetches the feed
  plus every product page from a running `next start` and diffs
  price / sale / availability / image / link.
- Validate the feed XML (`xmllint --noout`).
- The migration is tested on the local Postgres 17 (127.0.0.1:5499), never prod.
  The owner applies it in the SQL Editor.

## Manual test steps (after deploy)

1. Apply `0092_merchant_feed.sql` in the Supabase SQL Editor **before** deploying.
   Run its verification query and confirm the PostgREST reload line ran.
2. Open `https://khemperfumes.com/feeds/google-merchant.xml` and check the item count and one item.
3. Merchant Center → Products → Add products from a file → Scheduled fetch:
   URL above, daily, country Egypt, language English, currency EGP. Click
   "Fetch now".
4. Merchant Center: confirm the shipping (EGP 90, free ≥ EGP 1,400) and return
   (14 days) settings match D8/D9. Turn on **automatic item updates** (price +
   availability).
5. Rich Results Test (https://search.google.com/test/rich-results) on:
   `/perfume/kyphi`, `/perfume/sunlit-citrine`, `/ritual/onyx-night-body-mist`,
   `/ritual/onyx-night-hair-mist`, `/set/initiation-set`,
   `/set/gilded-offering-set`, `/ar/perfume/kyphi`.
6. Admin: change one product's stock to 0 and fetch the feed (out_of_stock).
   Restore it.
7. Brand (off-site, owner): in Search Console, request indexing of `/`. Make
   sure the Instagram, Facebook and Pinterest bios link to khemperfumes.com.
   Create or verify a Google Business Profile **only if** there is a real
   visitable address.

## Open questions for the owner

- **Q1.** Do the products carry registered GS1 barcodes (GTIN/EAN)? If yes, the migration adds `gtin`.
- **Q2.** Is the prepaid return label free for a change-of-mind return? What does the Merchant Center return policy say (window, fees)?
- **Q3.** Is there a delivery time you're willing to publish (e.g. 1–2 days handling, 2–5 days transit)? If not, it's omitted.
- **Q4.** Were any existing ratings written by the house, staff, friends, or as tests?
- **Q5.** OK to commit the pending SEO/AI-search diff on its own branch first (D0)?

## Outcome (2026-12-12, implemented on `feat/google-merchant`, not pushed, not deployed)

**Owner answers (2026-12-12):**
- Q1, no GTINs. Brand + MPN (SKU), and no `gtin` column.
- Q2, a damaged or wrong item returns free; a change of mind pays EGP 80 return shipping. Merchant Center currently has only "free shipping on orders above EGP 1,000" and no fee below it.
- Q3, delivery within 3 days.
- Q4, **test ratings exist**.
- Q5, the SEO work is merged (#36), so this branches from `main`.

**Built as planned, with these deviations:**
- **Returns markup is split by where Google reads it** (per Google's return-policy docs, re-read before coding):
  - `customerRemorse*` / `itemDefect*` are organisation-level only, so the full policy sits on `Organization.hasMerchantReturnPolicy`: 14 days, EGP 80 remorse return shipping, free for defects, `FullRefund`.
  - Each `Offer` carries the supported subset: 14 days, `ReturnShippingFees` EGP 80. Discovery sets get `MerchantReturnNotPermitted`.
- **Delivery time:** `transitTime` 1–3 days, with no `handlingTime` claimed (none was stated).
- **Visible copy fixed to match the markup:**
  - Both locales' trust badge said **"7-Day Returns"** while the published policy says 14. Corrected to 14.
  - The product page's Delivery & returns note now says "Delivered within 3 days".
- **Live shipping terms are EGP 50 / free from EGP 1,000** (the stored row), not the 90/1,400 the old code fallback names. The markup reads the row.
- **A catalogue data finding.** Body mists are stored with concentration `ATTAR_OIL`, and hair mists with `PARFUM`. The site never prints these (mist pages show the range). The feed now names mists by their range ("KHEM Onyx Night Body Mist 100 ml") and omits that concentration. The stored values are untouched.
- The hair mists' `g:id` is their legacy row id (`…-room-spray`). It is stable and invisible to shoppers; the links use the current `…-hair-mist` slugs.
- **Arabic:** only the brand *as a title* was unified to `عطور كيم`, with Latin KHEM added on the home title. The dictionary's rule ("كِيم" in running prose) was kept.
- **Admin create path:** `create_product_with_initial_stock()` ignores unknown JSON keys, so a ticked "Hide from Google Shopping" on a new product is written by a follow-up update. A failure there is reported to the editor.

**Verification:**
- `tsc`, `eslint` (whole repo) and `next build` are clean. All 17 `scripts/*.test.ts` pass, including the new `merchant-feed.test.ts` (24 tests, with feed ↔ markup parity).
- **Real data, read-only via the publishable key:** the feed query + builder against production (minus the not-yet-existing column filter) produced **28 items**, and `xmllint` reports valid XML.
- **Local `next start`:**
  - all 28 products × 2 locales = **56 pages, 0 mismatches** between page JSON-LD, visible EGP price and the feed (price, sale strikethrough, availability, URL, MPN, image, return category);
  - 18 pages carry `aggregateRating` and 0 carry `review` (no rated comment with a name and text exists yet).
- **Feed without the column (production today):** 503, `Retry-After: 3600`, `no-store`. This is the designed failure, and proof the migration must go first.
- **Crawler currency:** a US human gets the `USD` cookie; Googlebot gets none (EGP).

**Owner steps:**
1. Hide the test ratings in the admin before relying on stars.
2. Apply 0092, then deploy.
3. Set up Merchant Center (`src/docs/google-merchant.md`).
4. Update the Returns & Exchanges page text to state the EGP 80 change-of-mind return shipping (it says "prepaid label" today).

### Follow-up (2026-12-12, owner: "keep 14 days, delivery 3 days, mists Parfum, audit, test, push")

- **Returns stay 14 days.** The live legal pages were already consistent. The pending local seed edit that changed the Terms to "seven days" was discarded. No other return-window claim says 7. The remaining "seven business days" (complaint replies) and "five to ten working days" (bank refunds) are not about returns or delivery, so they stay.
- **Delivery is 3 days everywhere the code states it:**
  - product page note and markup (`DELIVERY_MAX_DAYS`);
  - the shipped-order email (EN + AR), which promised two working days in Cairo and three to five elsewhere;
  - a code comment in `src/lib/shipping.ts`.

  The live Terms page states no figure ("estimates in business days"). If one is wanted, add it in the admin (legal documents are stored rows).
- **Delivery fee:** the owner set the stored fee to **EGP 80** (live: `feeInCents 8000`, free from EGP 1,000). The markup reads the row, so no code change was needed. Merchant Center must say EGP 80 below EGP 1,000.
- **Mists are Parfum:** `0092` now also sets `concentration = PARFUM` on every BODY_MIST / HAIR_MIST row. They were ATTAR_OIL / PARFUM, and the site never prints the value. The feed states it as a product detail ("Concentration: Parfum"). Titles keep the range name ("KHEM Onyx Night Body Mist 100 ml"), which matches the page. Tested on a throwaway Postgres 17: it applies twice cleanly, mists become PARFUM, others are untouched, and anon cannot read `costInCents`.
- **Display currency:** kept as built. Visitors in Egypt and Google's crawlers see EGP; other visitors see a converted figure. That is the safest arrangement for Merchant Center.

