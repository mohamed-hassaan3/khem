# SEO & AI-search fixes from the public audit

Requested by the owner on 2026-12-08. **Audit done; nothing in `src/` changed
yet.** This prompt is the plan to approve. No commit, no deploy, no DNS, no
production data change until the owner approves the diff.

## Goal

Act on the parts of the public SEO / AI-search audit that are **true for this
codebase**, adapted to what is actually here. Fix the duplicate pages and
titles the live crawl found. Fill the structured-data gaps using stored data
only. Report anything that needs an owner decision or a business fact instead
of inventing it.

## Skills read

- `AGENTS.md`: §1 rules, §2 workflow, §8 (revalidate windows are backstops;
  `src/lib/admin/revalidate.ts` is the freshness mechanism, and a new public
  surface quoting stored data must be added there), §8.1 (pre-launch cover),
  §10.2.
- `prompts/seo-sitemap.md`: the sitemap/robots work merged in #33.
- `node_modules/next/dist/lib/metadata/types/metadata-interface.d.ts`:
  `RobotsFile` has only `rules`, `sitemap` and `host`, so there is no field for
  a `Content-Signal` line.
- `supabase` skill: not needed (no schema change). `clerk` and `ai-sdk`: not
  involved.

## Detected stack (answers to the audit's "identify the framework")

| Question | Answer |
| :-- | :-- |
| Framework | **Next.js 16 App Router** (custom frontend). Not Shopify, Liquid or Laravel |
| Hosting | Hostinger VPS → nginx → one `next start` (PM2), behind Cloudflare. **HTML is never edge-cached** (`prompts/cdn-cloudflare.md` §4) |
| Routing | `src/app/[locale]/…`, `as-needed` prefixing: English has no prefix (`src/proxy.ts` rewrites into `/en/*`), Arabic is `/ar/*` |
| Metadata | `localeMetadata()` in `src/lib/i18n/metadata.ts`: title, description, canonical, hreflang (`en`, `ar`, `x-default`) and the full OpenGraph block, per page via `generateMetadata` |
| Sitemap | `src/app/sitemap.ts` + `src/services/sitemap.ts` (strict, throws rather than publishing empty). Hourly backstop + on-demand `revalidateSitemap()` |
| robots.txt | `src/app/robots.ts` (typed `MetadataRoute.Robots`, force-dynamic) |
| Structured data | `src/lib/structured-data.ts`, serialised only through `jsonLdHtml()` (`src/lib/json-ld.ts`, escapes `<`). `organizationGraph()` is in the `[locale]` layout; `productGraph()` is on `/perfume`, `/ritual` and `/set`. **`collectionGraph()` exists but is never called** |
| Collection template | `src/app/[locale]/collections/[slug]/page.tsx`, one URL space for categories, collections, the merch page (`best-sellers`), the five scent families and `scent-families` |
| llms.txt | static `public/llms.txt`, 2 links, hand-written |
| MCP | **none.** No MCP server, tools or endpoint exist in this repo |

## Audit, 2026-12-08 (live site, read-only)

I crawled all **132 sitemap URLs** (EN + AR):

| Check | Result |
| :-- | :-- |
| HTTP status | 132 × 200 |
| H1 count | **exactly 1 on every page** |
| Canonical | self-referencing on every page, equal to the sitemap `<loc>` |
| `<title>` count | 1 per page |
| Meta description | present on every page, **no duplicates** |
| JSON-LD syntax | valid on every page. Organization + WebSite everywhere. Product + Offer + BreadcrumbList on all 28 product pages ×2 locales. **No duplicate Product blocks** |
| hreflang | `en`, `ar`, `x-default`, bidirectional, matches the sitemap alternates |
| robots.txt | valid; disallows `/api/`, account, admin, cart, sign-in, sign-up (both trees); names the sitemap. `/checkout` and `/search` send `noindex, follow` instead (deliberate, see `robots.ts`) |
| Product price | `productGraph()` reads `priceInCents` (EGP piastres) ÷ 100 with `priceCurrency: "EGP"`, and availability from `inventory`: real catalogue data, never the display-currency conversion |

### The four collection URLs the audit named

| URL | Live answer | Canonical | In sitemap | What it is |
| :-- | :-- | :-- | :-- | :-- |
| `/collections/discovery` | 200, title "Discovery Sets" | self | yes | **Category** `discovery` (kind DISCOVERY) |
| `/collections/discovery-sets` | 200, title "Discovery" | **self** | **yes** | **Collection** `discovery-sets`, the *only* collection in that category |
| `/collections/gift-set` | 200, title "Gift Sets" | self | yes | **Category** `gift-set` (kind GIFT) |
| `/collections/gift-sets` | 200, title **"Gift Sets"** | **self** | **yes** | **Collection** `gift-sets`, the *only* collection in that category |
| `/discovery`, `/gift-set` | 308 → the category URL | | | legacy redirects, `next.config.ts` |

`0046_range_collections.sql` made each range a category holding one
collection: "a category of one collection is the honest shape". The side
effect is that **both levels render a page with the same three products**,
each canonicalising to itself and both in the sitemap. That is two indexable
URLs per shelf in each language (8 URLs, 4 pairs), and for gift sets the two
pages even share a `<title>`.

**Canonical, live destination:** the **category** URLs, `/collections/discovery`
and `/collections/gift-set` (and their `/ar/` twins). They carry the curated
SEO copy (`dict.discovery.meta`, `dict.giftSet.meta`), they are what the
navigation (`0048_navigation.sql`: `CATEGORY discovery` / `gift-set`), the
footer links (`src/constants/navigation-pages.ts:215-216`), the voucher page
link and both legacy 308s already point at, and they are the URLs Google has
had longest.

**Links that point at the duplicate:** the breadcrumb (visible
`<ProductBreadcrumb>` and the JSON-LD `BreadcrumbList`) and the back link on
all six `/set/*` pages use `/collections/${collection.slug}`, i.e.
`/collections/discovery-sets` or `/collections/gift-sets`.

### Duplicate titles

| Pages | Shared title |
| :-- | :-- |
| `/ritual/onyx-night-body-mist` & `/ritual/onyx-night-hair-mist` | `ONYX NIGHT \| KHEM Perfumes` |
| `…/sunlit-citrine-body-mist` & `…-hair-mist` | `SUNLIT CITRINE \| KHEM Perfumes` |
| `…/ivory-temple-body-mist` & `…-hair-mist` | `IVORY TEMPLE \| KHEM Perfumes` |
| `…/silk-serenity-body-mist` & `…-hair-mist` | `SILK SERENITY \| KHEM Perfumes` |

The same four pairs repeat in Arabic (`… | عطور كيم`). In all, **8 duplicate
pairs** (16 pages) plus the gift-set pair. `/ritual/[slug]` uses
`product.name` alone, and a body mist and a hair mist share the product name
by design.

### Visible business values (what exists, what doesn't)

| Value | Where it is visible | Status |
| :-- | :-- | :-- |
| Address | Footer, every page: "Boutique · New Cairo, Cairo, Egypt" (`dict.footer.boutiqueAddress`, EN + AR) | Locality only; no street, no postal code |
| Email | `/contact` `mailto:` = `"BoutiqueSetting"."conciergeEmail"`; `/stockists` `mailto:` = `wholesaleEmail` | Stored setting, editable in the admin |
| Telephone | **None.** Footer has a commented-out `tel:+20000000000` placeholder rendering an **empty `<a>`** with no href or text | Missing |
| Social profiles | `"SocialProfile"` rows → already in `sameAs` | Done |
| Ratings | Product pages render `<RatingSummary>` (average + count, server-rendered) from published `product_comment` ratings, when count > 0. Live on several perfumes | Real, visible, **not purchase-verified**; comments publish by default (`is_published default true`), admin can hide |

## Decisions (defaults shown; the owner can overrule any)

- **D1. Consolidate the two single-collection shelves onto the category URL by
  canonical, not by redirect.** Rule (data-driven, no slugs in code): *a
  collection that is the only collection of its category is represented by the
  category page.* For such a collection:
  - `/collections/<collection>` sends `<link rel="canonical">` and hreflang for
    the **category** path (the page still renders, so no visitor or bookmark
    breaks);
  - it is **left out of the sitemap**;
  - every internal link to it (the set breadcrumb, JSON-LD breadcrumb, back link)
    points at the category.

  The moment an admin adds a second collection under Discovery or Gift, the rule
  stops applying and the collection becomes a page of its own again with no
  code change. Body Care (Body Mist + Hair Mist) and Fragrances are unaffected.
  *Alternative:* hard-coded 308s for the two slugs in `next.config.ts`. That is a
  stronger signal, but it hard-codes catalogue structure and would silently hide
  a future second collection. Not recommended.
- **D2. `AggregateRating` on product pages: yes, when the visible summary
  shows.** It uses the same `getProductRatingSummary()` value the page renders
  (`ratingValue` = average to 1 dp, `ratingCount` = count, `bestRating` 5,
  `worstRating` 1), and only when `count > 0`. **No `Review` entities**: the
  thread is paginated and partly client-rendered, so individual reviews in
  the markup could disagree with what the page shows. ⚠ This reverses a
  documented earlier choice in `structured-data.ts` ("comments are not a
  moderated review corpus"). Google permits first-party product ratings that
  are visible on the page, but the owner must confirm they are content to
  present comment ratings as product ratings. If not, D2 is dropped and
  nothing else changes.
- **D3. Organization gets the address that is already visible, and the email.**
  `address: PostalAddress { addressLocality: "New Cairo", addressRegion:
  "Cairo", addressCountry: "EG" }`, the exact footer value with no street
  invented. `contactPoint { contactType: "customer service", email:
  <conciergeEmail> }` from the same setting `/contact` renders (one cached
  settings read in the layout, alongside `getSocialProfiles()`). **No
  `telephone`** (none exists). The empty footer `<a>` is removed; a `tel:`
  link is rendered only if a phone value is ever stored. *Open for the owner:*
  is "New Cairo" a real boutique address or a brand location line? If the
  latter, D3 drops the address and keeps only the email.
- **D4. Ritual titles name the range:** `title = "<product name> <collection
  name>"`, e.g. `ONYX NIGHT Body Mist | KHEM Perfumes` /
  `ONYX NIGHT بخّاخ الجسم | عطور كيم`, using the collection row's own localized
  name. The same goes for `ogTitle`. H1, product JSON-LD `name` and stored data
  are unchanged. Perfume and set titles are already unique and stay as they are.
- **D5. Collection pages get `CollectionPage` JSON-LD** via the existing
  `collectionGraph()`, on every `/collections/*` shape (index, category,
  collection, best-sellers, scent family, scent-families). `name` and
  `description` are the values the page itself renders, and `url` is the
  page's **canonical** (so a D1 collection points at the category). **No
  `BreadcrumbList`** on these pages: they render no visible trail, and the
  module's own rule is "breadcrumb markup only for a visible trail". So
  `collectionGraph()` gets `crumbs` made optional.
- **D6. llms.txt becomes generated, not hand-written.** Delete
  `public/llms.txt` and add `src/app/llms.txt/route.ts`, a plain-text
  llms.txt built from the same strict data the sitemap reads: house summary,
  the canonical shelves (categories + collections, minus D1 duplicates), every
  live product (name, one-line stored description, canonical URL), journal
  articles and the editorial pages, with a line saying every page also exists
  in Arabic under `/ar`. **No prices** (the storefront shows six currencies; a
  price in a text file is a second copy that can go stale). `revalidate =
  3600`, refreshed on demand by adding `revalidatePath("/llms.txt")` to
  `revalidateSitemap()`. A failed read throws, so the last good file keeps
  serving and nothing is published empty. `.txt` is already outside the
  proxy matcher.
- **D7. No `Link:` response header.** No registered link relation exists for
  llms.txt, and `rel="alternate"` would claim each page has a text version of
  *itself*, which is false until D8 exists. Documented, not added.
- **D8. Markdown content negotiation (`Accept: text/markdown`): deferred to
  its own task.** It *is* feasible here: HTML is not edge-cached, so a
  `Vary: Accept` response is safe, and `src/proxy.ts` could rewrite such
  requests to a route handler. It is still a second rendering of every page
  type that must be kept in sync, so it is too large to slip into this diff.
  The design goes in the final report.
- **D9. No MCP server card.** The site exposes no MCP tools; publishing a card
  would advertise endpoints that do not exist.
- **D10. `Content-Signal` is reported, not added** (it is the owner's policy
  call). Exact text in the final report. Note: adding it means turning
  `robots.ts` into a `robots.txt/route.ts` handler, because Next's typed
  robots object cannot carry the line.

## Files likely to change

| File | Change |
| :-- | :-- |
| `src/lib/routes.ts` | `collectionPagePath(collection, categoryCollectionCount)` (D1), shared by page, sitemap, breadcrumbs |
| `src/app/[locale]/collections/[slug]/page.tsx` | canonical via D1; `CollectionPage` JSON-LD on every branch (D5) |
| `src/app/[locale]/collections/page.tsx` | `CollectionPage` JSON-LD (D5) |
| `src/app/sitemap.ts` (+ `src/services/sitemap.ts` if the count needs it) | omit D1 collections |
| `src/app/[locale]/set/[slug]/page.tsx`, `ritual/[slug]/page.tsx`, `perfume/[slug]/page.tsx` | breadcrumb + back link via D1; D2 rating into `productGraph`; D4 ritual title |
| `src/lib/structured-data.ts` | optional `rating` on `productGraph` (D2); `address`/`contactPoint` on `organizationGraph` (D3); optional crumbs on `collectionGraph` (D5); module doc updated where D2 reverses it |
| `src/app/[locale]/layout.tsx` | pass address + concierge email to `organizationGraph` (D3) |
| `src/components/Footer.tsx` | remove the empty placeholder `<a>` (D3) |
| `src/app/llms.txt/route.ts` (new), `public/llms.txt` (deleted), `src/services/sitemap.ts` or a sibling strict read | D6 |
| `src/lib/admin/revalidate.ts` | `/llms.txt` in `revalidateSitemap()` (D6) |
| `src/docs/seo-content-proposals.md` | **already written** with this prompt: the eight content outlines (not published anywhere) |

Nothing in pricing, checkout, auth, payments, schema or migrations.

## Implementation requirements

- Every JSON-LD block goes through `jsonLdHtml()`. No second serialiser.
- Every value comes from a stored row, the dictionary the page renders, or
  the request. Where a value is missing, **omit the property**.
- JSON-LD values equal visible values: rating = the `<RatingSummary>` numbers;
  address = the footer string's parts; collection name/description = what the
  page renders.
- One `Product` block per product page (unchanged), one `CollectionPage` per
  collection page, `Organization`/`WebSite` once from the layout.
- D1 must compute the sibling count from the same `getCollections()` the page
  already reads (React `cache()`d), not a new uncached query per render.
- Arabic and English: every change works for both trees. The D4 title uses the
  localized collection name. hreflang continues to come only from
  `localeAlternates()`.
- TypeScript strict, no `any`. Follow the existing doc-comment style (why, not
  what), briefly.

## Security requirements

- Stored text reaches `<script>` only via `jsonLdHtml()` (stored XSS guard).
- The llms.txt route reads through the **publishable** key (RLS decides what is
  public, as for the sitemap). It never uses the service-role client and never
  lists unpublished articles or archived products.
- No new env vars, no secrets in output. `ADMIN_EMAILS` and the test admin are
  untouched.

## Acceptance criteria

1. `/collections/discovery-sets` and `/collections/gift-sets` (both locales)
   render 200 with canonical + hreflang pointing at `/collections/discovery` /
   `/collections/gift-set`, and are absent from `/sitemap.xml`.
2. Set-page breadcrumbs (visible + JSON-LD) and back links go to the category.
3. No two sitemap URLs share a `<title>`; ritual titles name Body Mist / Hair Mist.
4. Every `/collections/*` page has exactly one `CollectionPage` whose `url`
   equals its canonical.
5. Product pages with ratings carry `aggregateRating` equal to the visible
   summary; pages without ratings carry none (D2).
6. Organization has the footer address + concierge email, no telephone, no
   placeholder (D3).
7. `/llms.txt` is `text/plain`, lists only canonical URLs, and changes after an
   admin product save without a deploy.
8. Still true: 1 H1 per page, unique descriptions, valid JSON-LD, self or D1
   canonical, robots.txt unchanged, hreflang pairs intact.

## Checks to run

- `npx tsc --noEmit`, `npm run lint`, `npm run build` (there is no test script
  in `package.json`; say so in the report).
- Against `npm run start` on the build: the crawl script from this audit
  (status, H1, title/description uniqueness, canonical == loc, JSON-LD parse +
  types) over the **local** `/sitemap.xml`, plus the four collection URLs, one
  scent family, one perfume, one ritual, one set, `/` and `/ar`.
- Structured data: the JSON-LD extracted from those pages checked locally for
  required Product/Offer/AggregateRating/CollectionPage properties. External
  validators (Rich Results Test) are the owner's step after deploy, since they
  need a public URL.

## Manual test steps (after implementation)

1. `npm run build && npm run start`.
2. `curl -s localhost:3000/collections/gift-sets | grep canonical` →
   `…/collections/gift-set`. Same for `/ar/collections/discovery-sets`.
3. `curl -s localhost:3000/sitemap.xml | grep -c "gift-sets\|discovery-sets"` → 0.
4. Open `/set/initiation-set`: the breadcrumb's middle crumb goes to
   `/collections/discovery`.
5. Open `/ritual/onyx-night-hair-mist`: tab title "ONYX NIGHT Hair Mist | KHEM
   Perfumes"; `/ar/…` shows the Arabic range name.
6. View source on a rated perfume: `aggregateRating` numbers = the stars block.
7. `curl -s localhost:3000/llms.txt`: plain text, no `discovery-sets`/`gift-sets`.
8. After deploy (owner): Rich Results Test on one perfume and one collection;
   resubmit the sitemap in Search Console.

## Outcome (2026-12-08, implemented, not committed, not deployed)

Approved as written ("execute"); every default decision applied.

- **Built and checked in isolation.** Another session was building the Paymob
  work in this same working tree at the time, so verification ran on a clean
  copy: committed `HEAD` + only this task's files, with its own `npm ci`.
  `tsc --noEmit` clean, `eslint` (whole repo) clean, `next build` passes. There
  is no test script in `package.json`.
- **Local crawl of the production build** (`next start`, every sitemap URL +
  the four `-sets` URLs): sitemap **132 → 128** URLs (the `-sets` pairs gone);
  every page 200, exactly one H1, canonical = `<loc>`, valid JSON-LD, no
  duplicate entity types; **0 duplicate titles** (was 9 pairs), 0 duplicate
  descriptions; exactly one `CollectionPage` per collection page with `url` =
  canonical; `/collections/{discovery,gift}-sets` (EN + AR) render 200 with
  canonical + hreflang naming the category; **34 distinct internal collection
  links, all 200, none to a `-sets` URL**; `robots.txt` byte-identical to live.
- **Ratings:** 8 perfumes carry `aggregateRating`; each equals the visible
  stars and count. Unrated products carry none.
- **Organization:** `PostalAddress` New Cairo / Cairo / EG, `contactPoint`
  with the concierge email. No `telephone`.
- **One addition to the plan:** the `/collections` overview's chapter rail
  and chapter doors also linked to `-sets`. The rule moved into a pure
  `collectionShelfSlug()` in `src/lib/routes.ts`, used by the sitemap, the
  overview and `getCollectionShelf()`, so the three cannot disagree.
- **Known lag:** the Organization email sits in the layout, so a concierge
  email changed in the admin reaches each page's markup as that page next
  regenerates (15 min–1 h backstops), not instantly.

**Owner steps after deploy:** Rich Results Test on one rated perfume and one
collection page; resubmit `/sitemap.xml` in Search Console; confirm whether
"New Cairo" is a visitable boutique (D3); decide the `Content-Signal` line
(D10).

## Follow-up (2026-12-12, owner answers)

- **Phone:** none, and email only. No `telephone` and no `tel:` link.
- **New Cairo boutique: opening soon** (planned hours 10:00–24:00; online
  shopping 24/7). D3 is revised: the Organization **no longer carries an
  address**, because there is nothing to visit yet. When the boutique opens,
  describe it as its own `Store` with a street address and
  `openingHoursSpecification`, once `/stockists` shows them.
- **Body mists:** one product, three forms (perfume, body mist, hair mist).
  `supabase/sql/0089_body_mist_descriptions.sql` gives the four body mists
  their perfume's notes (EN + AR, guarded on the wrong copy), and the seed
  matches. After applying it, run `npm run embed`. `IngredientUsage` rows are
  still inconsistent across the three forms; the house has to confirm them.
