# Sitemap & SEO for the self-hosted site

Requested by the owner on 2026-12-08. **Audit done; nothing changed yet.** This
prompt is the plan to approve.

## Goal

Make the sitemap and crawl setup fit the VPS and help Google index and show the
products:

1. The sitemap stays fresh without a deploy.
2. Product pages list their images (Google Images / Shopping).
3. `lastModified` for products is real and reliable.
4. An empty or partial sitemap is never published silently.
5. Nothing from the pre-launch cover still affects crawling; robots.txt and
   sitemap.xml are verified on https://khemperfumes.com.

## Skills read

- `AGENTS.md` §8 (revalidation windows are backstops; on-demand revalidation in
  `src/lib/admin/revalidate.ts` is the freshness mechanism), §8.1 (pre-launch
  cover), §9 (migrations: the owner applies them by hand).
- `supabase` skill: the trigger migration, PostgREST implications.
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`:
  `images: string[]` per entry (renders `<image:image><image:loc>`).
- No Clerk / AI SDK involvement.

## Audit (2026-12-08, live site and code)

### What is live

| Check | Result |
| :-- | :-- |
| `https://khemperfumes.com/robots.txt` | 200, `text/plain`, correct rules, names the sitemap. Still disallows **`/prelaunch`** |
| `https://khemperfumes.com/sitemap.xml` | 200, `application/xml`, **132 URLs** (EN + AR, hreflang pairs), **0 images**, `lastmod` on 22 entries only (journal + legal) |
| Sitemap vs database (read-only, public key, same filters) | **Matches exactly today**: 14 perfumes, 8 ritual, 6 sets, 7 collections, 6 articles; nothing extra, nothing missing. It was rebuilt by today's deploy, so this doesn't prove it refreshes between deploys |
| Pre-launch flag | **Off**: `/` serves the storefront, `/prelaunch` answers 404, `KHEM_PRELAUNCH` is empty in the env template |
| Unknown URLs | 404 (the "soft 404" noted in `prompts/vercel-usage-reduction.md` F6 is already fixed) |

### 1 · Freshness: how the Vercel period left things

- **`src/app/sitemap.ts` has no `revalidate` export**, so the build marks it
  fully static (`○ /sitemap.xml`). It is generated once per deploy.
- **On-demand refresh already exists:** `revalidateSitemap()` →
  `revalidatePath("/sitemap.xml")` runs on every product, collection, category
  and article write in the admin. Whether `revalidatePath` regenerates a
  *static metadata route* on this server is **unverified**; it is the first
  thing to test.
- **Pages:** the Vercel cost work (`prompts/vercel-usage-reduction.md`)
  lengthened every window: product/ritual/set/collection/cart 300–600 s →
  **3600 s**, home and editorial 3600 s → **86400 s**, legal 86400 s →
  **604800 s**. On-demand revalidation covers admin edits. **It does not
  cover changes made in the Supabase SQL Editor or by hand-applied
  migrations**, which is how this project changes data outside the admin. Those
  wait out the whole window: up to a day for home and the journal, a week for
  legal pages.
- On the VPS a regeneration costs one render and a few Supabase reads, only
  when a page is requested after its window. There is no ISR-write bill
  any more.

### 2 · Images

`ProductImage` holds 86 rows, **all absolute `https://res.cloudinary.com` URLs**
(no characters that need XML escaping): 4 per fragrance, 3 per body-care
product, 1 per set. None are in the sitemap today.

### 3 · `Product.updatedAt`

- Column exists (`0001_catalog.sql`, `default now()`). **No database trigger**
  maintains it.
- The app sets it by hand in three places: the product form
  (`catalog.ts:718`), archive (`:829`) and the story save (`story.ts`). The
  stock RPCs (`0042`) also set it.
- **Not updated by:** image changes (`ProductImage` is replaced wholesale),
  material/notes changes (`ProductMaterial`, `IngredientUsage`), and any edit in
  the SQL Editor or a migration. So the date can be weeks older than what the
  page shows.
- The sitemap ignores it: the comment says "the catalog has no `updatedAt`
  column yet", which is out of date.
- `Collection.updatedAt` and `Category.updatedAt` exist and are set by their
  admin saves (`catalog.ts:278`, `:418`). Articles have only `publishedAt`.

### 4 · Silent empty sitemap

Every catalogue read the sitemap uses (`getProductSlugs()` and friends)
returns `[]` both when Supabase is unreachable **and** when the env vars are
missing (`getSupabasePublic()` → `null`), logging at most one line. Because
the sitemap is static, a deploy during a Supabase blip would publish a
static-pages-only sitemap until the next deploy. Nothing would say so, and
Google would read it as "the products are gone".

### 5 · Pre-launch leftovers

Only the `"/prelaunch"` line in `src/app/robots.ts`. The route answers 404
while the flag is off, so the line is harmless, but it advertises a path that
doesn't exist. Nothing else from the cover reaches crawling: the proxy block
short-circuits when off, and Nav/Footer guards render the normal chrome.

## Decisions (proposed)

1. **Sitemap: ISR with a 1-hour backstop, on-demand refresh as the main
   mechanism.** `export const revalidate = 3600` in `sitemap.ts`. Admin writes
   keep calling `revalidateSitemap()`; the hour catches SQL Editor / migration
   changes. Verified on a local production build: after `revalidatePath` the
   next request regenerates (timestamped log line), before and after.
2. **Page windows for the VPS (backstops only, shortened):**

   | Routes | Now | Proposed |
   | :-- | --: | --: |
   | `/perfume`, `/ritual`, `/set`, `/collections/[slug]`, `/cart` | 3600 s | **900 s** |
   | `/`, `/collections`, `/new-arrival`, `/journal`, `/journal/[slug]`, editorial pages | 86400 s | **3600 s** |
   | Legal pages | 604800 s | **86400 s** |

   That means at most one extra render per page per window, and only when
   someone visits. AGENTS.md §8 and the header of `revalidate.ts` are updated
   to say the windows are now sized for SQL-side edits on a self-hosted box.
   Nothing becomes `force-dynamic`; pages stay prerendered.
3. **Images:** each `/perfume`, `/ritual` and `/set` entry (EN and AR) lists that
   product's `ProductImage` URLs, primary first then `sortOrder`, https only.
4. **`updatedAt` maintained by the database, not by memory:** migration
   `supabase/sql/0087_product_updated_at.sql` (given to you, **not run by me**):
   - `BEFORE UPDATE` on `"Product"`: sets `"updatedAt" = now()` when anything
     other than `embedding`, `search_document`, `search_document_ar` or
     `"updatedAt"` itself changed. (A re-embed is not a content change; a
     price, text or stock change is.)
   - `AFTER INSERT/UPDATE/DELETE` on `"ProductImage"`, `"ProductMaterial"`,
     `"IngredientUsage"`: touch the parent product's `"updatedAt"` (old and new
     slug on an update).
   - Idempotent (`create or replace`, `drop trigger if exists`); no data
     rewrite; no API-visible schema change (no PostgREST reload needed, but
     harmless).
   - The three manual `updatedAt` writes in the app stay. They are now
     redundant but correct.
5. **`lastModified` in the sitemap:**
   - Product pages: `Product.updatedAt`.
   - Collection/category pages: the later of their own `updatedAt` and their
     newest product's.
   - Journal: `publishedAt` (unchanged).
   - Static pages: none, since there's no honest date.
   - The outdated comment is replaced.
6. **Failure is loud, and it never replaces a good sitemap:** a small
   `src/services/sitemap.ts` reads everything the sitemap needs in a few
   queries and **throws** when Supabase isn't configured, a query errors, or
   the catalogue comes back with zero products. Effect:
   - At build: the build fails. `deploy.sh` then keeps the current release
     live, and the deploy log says why.
   - At a background refresh: Next keeps serving the last good sitemap and logs
     `[sitemap]` in `pm2 logs khem`. *(Corrected during implementation: true
     for the hourly window only. After an on-demand refresh the sitemap
     answers 500 until a regeneration succeeds; see Outcome.)*
   - Runbook health check gains a one-liner that counts sitemap URLs.
   - **Consequence:** a build without Supabase env vars fails at the sitemap.
     Production always has them; it's the right trade for a live shop.
7. **robots.txt:** `/prelaunch` is disallowed **only while the flag is on**
   (`prelaunchEnabled()`), so turning the cover on again still protects it, and
   today's file no longer lists a dead path. Everything else unchanged.

## Files likely to change

- `src/app/sitemap.ts`: revalidate, images, lastModified, failure; comment rewritten
- `src/services/sitemap.ts` (new): strict reads for the sitemap
- `src/app/robots.ts`: conditional `/prelaunch`
- `supabase/sql/0087_product_updated_at.sql` (new, **owner applies**)
- `src/app/[locale]/{perfume,ritual,set,collections/[slug],cart}/…/page.tsx` → 900
- `src/app/[locale]/{page,collections,new-arrival,journal,journal/[slug],heritage,craftsmanship,ingredients,about,contact,stockists}` → 3600
- legal pages → 86400
- `src/lib/admin/revalidate.ts` (header comment), `AGENTS.md` §8, `src/docs/hostinger-vps.md` (health line)
- `src/types/catalog.ts` (the outdated note, if it says the same)

## Security requirements

- The sitemap reads through the **publishable** key only, as today. RLS decides
  what is public; unpublished articles and archived products stay out.
- The migration's trigger functions are `security invoker`, use a fixed
  `search_path`, and touch only `"Product"."updatedAt"`.
- No new public route, no change to auth, CSP or admin actions.

## Acceptance criteria

- `sitemap.xml` lists every live product with `<image:image>` entries and a
  `<lastmod>` equal to its `updatedAt`, plus collection and category lastmods.
  It validates as XML.
- Local production build: change → `revalidatePath("/sitemap.xml")` → the next
  request serves a regenerated sitemap (proven with a timestamped log, not
  assumed).
- With Supabase unreachable (bad URL in a local build): `next build` fails
  naming the sitemap; at runtime the previous sitemap keeps being served and
  `[sitemap]` is logged.
- After you apply 0087: editing a product's images in the admin moves its
  `updatedAt` and its sitemap `lastmod`; re-embedding doesn't.
- `robots.txt` no longer lists `/prelaunch` (flag off), and does when
  `KHEM_PRELAUNCH=true` locally.
- `tsc`, `eslint`, unit tests, `next build` pass; the route table changes only
  in the revalidate values listed above.

## Checks to run

```bash
npx tsc --noEmit && npx eslint && npx tsx --test scripts/*.test.ts && npx next build
curl -s https://khemperfumes.com/sitemap.xml | xmllint --noout - && echo valid
curl -s https://khemperfumes.com/sitemap.xml | grep -c '<image:loc>'
curl -s https://khemperfumes.com/robots.txt
```

## Manual test steps (after deploy and after you run 0087)

1. Open https://khemperfumes.com/sitemap.xml: products show `image:loc` lines
   and dates.
2. In the admin, change one photo's order on a product and save. Reload the
   sitemap a few seconds later: that product's `lastmod` is today.
3. In the Supabase SQL Editor, `select slug, "updatedAt" from "Product" order by "updatedAt" desc limit 3;`
   shows that product first.
4. Google Search Console → Sitemaps → submit `https://khemperfumes.com/sitemap.xml`
   (or resubmit) and check "Success" with the discovered URL count.
5. https://khemperfumes.com/robots.txt: no `/prelaunch` line.

---

## Outcome (2026-12-08) — read before reusing this prompt

Branch `feat/seo-sitemap` (from main `2845853`). Implemented as planned;
one claim in decision 6 was corrected by measurement.

### Verified on a local production build

| Claim | Result |
| :-- | :-- |
| Same URLs as live | **Identical set, 132 URLs** (diffed against the live sitemap) |
| Images | **172 `<image:loc>`**: all 86 product photos, once per locale, primary first. Valid XML (`xmllint`) |
| `lastmod` | **100 entries** (was 22): products = `updatedAt`; collections and categories = later of own and newest product; journal index = newest article |
| On-demand refresh | `revalidatePath("/sitemap.xml")` → next request `MISS` + `[sitemap] generated …` logged → then `HIT`. The open question from the audit: **it works** |
| Build-time failure | Throws `SitemapDataError`; `next build` fails |
| Runtime failure | **Corrected:** when the hourly window lapses, Next serves the last good copy. After an *on-demand* refresh there is none to fall back on: **500** until a regeneration succeeds, then **recovers on its own** (tested: 500 ×3 with the forced failure, then 200 with 132 URLs once it cleared). Never a 200 with only static pages |
| robots.txt | No `/prelaunch` with the flag off; `Disallow: /prelaunch` with `KHEM_PRELAUNCH=true` **at runtime, no rebuild** (robots is now `force-dynamic`) |
| Route table | Same 148 routes; only change in render mode is robots ○ → ƒ; windows as tabulated in decision 2 |
| Checks | `tsc`, `eslint`, 84 unit tests, `next build`: pass |

The temporary test hooks (a local revalidate route, a forced-failure env
switch) were removed before committing.

### Migration 0087 — for the owner to apply

`supabase/sql/0087_product_updated_at.sql`. **Not run by Claude.** It was
tested on a throwaway local Postgres 17 with the real table shapes (generated
search columns, slug foreign keys with cascades):

- re-embed-only update: date unchanged
- the app's explicit `updatedAt` write: kept
- a price change, and a name change that drives the generated columns: stamped
- replacing photos in one transaction: that product only
- moving a material: both products
- deleting a note: stamped
- slug rename and product delete cascades: no errors
- re-applying: still 4 triggers

Until it is applied the sitemap still works; `lastmod` is then as good as the
app's manual writes.
