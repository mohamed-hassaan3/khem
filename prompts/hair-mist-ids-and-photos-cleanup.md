# Hair Mist cleanup — database IDs, enum leftovers, new photos

Requested 2026-12-13. The owner asked for a full audit of the app and the
database: anything still named for **Room Spray / Home Fragrance** becomes
**Hair Mist**, anything the mists still carry from **Gemstone** goes (the four
body mists and four hair mists now follow the Signature fragrances), with the
**database IDs** called out specifically. The owner also replaced the hair-mist
photographs in Cloudinary (the old ones showed ROOM SPRAY packaging); the site
must show the new ones.

## Goal

After this, the hair mists and their collection have Hair Mist IDs everywhere.
No mist row carries a Gemstone name. The enums no longer offer `ROOM_SPRAY` or
`HOME`. Every visitor sees the new HAIR MIST photographs, not a cached copy of
the old ones. Code comments, the seed export and the README describe the
catalogue as it now is. Customer-facing behaviour does not change otherwise.

## Skills read

- `AGENTS.md` (workflow, §9 PostgREST reload, §8 revalidate windows)
- `.agents/skills/supabase` (migrations, enum changes, grants)
- Memory: hair-mist migration (0083–0086), mists-follow-Signature (0090),
  Merchant feed (0092)

## Audit — what was found (read-only, live DB + repo, 2026-12-13)

### Database

| # | Where | What | Count |
|---|---|---|---|
| D1 | `Product.id` | `ivory-temple-room-spray`, `onyx-night-room-spray`, `silk-serenity-room-spray`, `sunlit-citrine-room-spray` (slugs are already `*-hair-mist`) | 4 |
| D2 | `Collection.id` | `room-spray` (slug and name are already `hair-mist` / Hair Mist) | 1 |
| D3 | `ProductImage.id` | The primary photo of each mist has a **Gemstone ID** that also names the wrong product: `amber-room-spray-image-0` belongs to Ivory Temple hair mist, `opal-…` to Onyx Night, `lapis-…` to Silk Serenity, `turquoise-…` to Sunlit Citrine; the body mists carry `amber/lapis/opal/turquoise-body-mist-image-0` the same way | 8 |
| D4 | `order_item_sales_ledger` (`collectionSlug`, `collectionName`) | 6 sold hair-mist lines recorded as `room-spray` / "Room Spray" (3 Ivory Temple, 2 Onyx Night, 1 Silk Serenity). Finance reports group them apart from Hair Mist. The `SalesLedgerRow` view reads this table | 6 |
| D5 | Enum `"ProductType"` | Still offers `ROOM_SPRAY` (no row uses it) | 1 value |
| D6 | Enum `"CollectionKind"` | Still offers `HOME` (no row uses it; the `home-fragrance` category is already gone) | 1 value |
| D7 | Function `product_type_matches_kind()` (trigger on `"Product"`) | Still has `ROOM_SPRAY` / `HOME` branches | 1 |
| D8 | `ProductImage.url`, `Collection.bannerUrl/cardUrl` (hair mist) | URLs unchanged since the photos were overwritten in place, so caches keyed on the URL can keep the old ROOM SPRAY pictures (see Photos) | 12 + 2 |

Checked and already clean: NavLink and Category have no Home Fragrance rows.
No mist is in the Gemstone collection. Mist names, descriptions and Arabic
copy don't mention room, home or gemstone. Every foreign key points at **slug**
(`ON UPDATE CASCADE`), never at `Product.id` or `Collection.id`, so renaming
IDs touches no other table.

Not changed (not about room spray). One Onyx Night body-mist story line says
incense was "something a room wore, not a person". That's history, not the
product. "Room No.125" in an order note. The words "room/غرفة" in journal
articles.

### Code (repo)

- No runtime code references `ROOM_SPRAY`, `HOME` or `room-spray`. That was
  removed in `chore/retire-home-kind`.
- **Stale comments** that still describe a home-fragrance range:
  `src/types/catalog.ts:324`, `src/app/[locale]/admin/products/[slug]/page.tsx:46`,
  `src/app/[locale]/ritual/[slug]/page.tsx:91`, `src/app/[locale]/collections/page.tsx:61`,
  `src/app/[locale]/collections/[slug]/page.tsx:86,310`, `src/constants/navigation-pages.ts:68,93`,
  `src/components/ecommerce/CategoryView.tsx:20`, `src/components/ecommerce/ProductGallery.tsx:33`,
  `src/lib/product-types.ts:10-16,48`, `src/lib/format.ts:223`,
  `src/lib/i18n/dictionaries/en.ts:1175`, `src/services/products.ts:74,88,372,797,879-880,908,1018,1087,1114`.
- `README.md:24`: "KHEM sells perfumes, body care, home fragrance and gift sets".
- `supabase/seed/catalog.json`: still exports the old IDs (`room-spray`,
  `*-room-spray`) and is refreshed by `npm run db:dump` after the migration.
- **Kept on purpose:** `next.config.ts` redirects from `/collections/room-spray`,
  `/collections/home-fragrance` and `/ritual/*-room-spray`. Old links and
  search results still need them. Applied migrations (`supabase/sql/00xx`) and
  `prompts/*` are history and are not edited.
- `src/docs/Product-Landing-Page-Navigation-Inventory-Updates.md` and
  `Confirmed-Four-Workstreams-…md` are the original planning briefs. They get a
  one-line "superseded" note at the top instead of being rewritten.

### Photos

All 12 hair-mist images were overwritten in Cloudinary on 2026-12-12 between
20:38 and 20:41 UTC, under the **same public IDs** (`room-spray-*`,
`box-*-room`, `Bottle-box-*-room`). I opened them: they now show the HAIR MIST /
*brume capillaire* bottle and box. A fresh request to the live site already
gets the new image. But the stored URLs are byte-for-byte the old ones, so any
copy already cached keeps showing ROOM SPRAY: browsers (31-day max-age), the
VPS's Next image cache and Cloudflare. Changing the version segment (`v…`) in
each stored URL makes it a new URL everywhere. Cloudinary serves the latest file
for any version number, and I verified that the old `v1790500142` URL already
returns the new file.

There are no Cloudinary API keys in `.env.local`, so I can't rename the files
themselves.

## Owner answers (2026-12-13) — these override the decisions below

1. Sales ledger relabel: **yes**.
2. Drop `ROOM_SPRAY` / `HOME`: **yes**.
3. Photos: the owner **deleted** the old hair-mist files (they now 404, so the
   live hair-mist pages show broken images until 0093 is applied) and uploaded
   **new WebP files for all 8 mists**, hair *and* body, under new names. All 24
   URLs were verified to answer 200 `image/webp`. Mapping, keeping today's
   gallery order (0 = bottle photo, 1 = box, 2 = bottle + box):

   | Product | 0 (primary) | 1 | 2 |
   |---|---|---|---|
   | ivory-temple-hair-mist | v1797147384/bottle-ivory-temple-hair | v1797147386/box-ivory-temple-hair | v1797147383/Bottle-box-ivory-temple-hair |
   | sunlit-citrine-hair-mist | v1797147385/bottle-Sunlit-Citrine-hair | v1797147388/box-sunlit-citrine-hair | v1797147384/Bottle-box-sunlit-citrine-hair |
   | onyx-night-hair-mist | v1797147385/bottle-onyx-night-hair | v1797147386/box-onyx-night-hair | v1797147384/Bottle-box-onyx-night-hair |
   | silk-serenity-hair-mist | v1797147385/bottle-silk-serinty-hair | v1797147387/box-silk-serenity-hair | v1797147384/Bottle-box-silk-serenity-hair |
   | ivory-temple-body-mist | v1797147134/body-mist-ivory-temple | v1797147135/box-ivory-temple-body | v1797147134/bottle-box-ivory-temple-body |
   | sunlit-citrine-body-mist | v1797147134/body-mist-sunlit-citrine | v1797147135/box-sunlit-citrine-body | v1797147135/bottle-box-sunlit-citrine-body |
   | onyx-night-body-mist | v1797147132/body-mist-onyx-night_1 | v1797147135/box-onyx-night-body | v1797147135/bottle-box-onyx-night-body |
   | silk-serenity-body-mist | v1797147134/body-mist-silk-serenity | v1797147135/box-silk-serenity-body | v1797147134/bottle-box-silk-serenity-body |

   (all `.webp` under `https://res.cloudinary.com/co1xzkhf/image/upload/`).
   The Hair Mist collection banner and card become the Onyx Night hair-mist
   bottle. A full DB scan found no other reference to the old mist photos
   (only `ProductImage` ×24 and the Hair Mist `Collection` banner/card), and
   none in code. The Merchant feed reads the same `ProductImage` rows
   (Google accepts WebP), so it follows automatically.
4. Body-mist SKUs: **yes** → `KHEM-BOD-ONX-100`, `KHEM-BOD-SUN-100`,
   `KHEM-BOD-IVO-100`, `KHEM-BOD-SIL-100`. The ledger keeps the SKU each line
   was sold under.

Enum rebuild detail found while preparing: the only dependants are the
columns `Product.productType`, `Collection.kind`, `Category.kind`, the two
indexes (rebuilt automatically by `ALTER COLUMN TYPE`), and the RLS policy
"Scent profile products are readable with products" on `ScentProfileProduct`,
which is dropped and recreated exactly as in 0085. plpgsql functions resolve
the type by name and need no change apart from `product_type_matches_kind()`.
`db:migrate` runs each file inside one transaction. It will also re-run 0092
first, because 0092 was applied by hand and isn't in the ledger. 0092 is
idempotent, so the re-run is harmless and gets recorded. After applying, save
once in **Admin → Navigation** to clear the page cache (see 0084 note in
`supabase/README.md`).

## Decisions / assumptions (confirm or correct)

1. **IDs follow the slug.** `Product.id` becomes `<fragrance>-hair-mist`.
   `Collection.id` becomes `hair-mist`. Each mist's primary image ID becomes
   `<product-slug>-image-0` (body mists too, which removes the Gemstone
   names). The other images keep their UUIDs.
2. **New version segment = the overwrite time** of each file, taken from its
   `Last-Modified` header (e.g. `v1797107948` for Onyx Night). Public IDs stay
   `room-spray-*`. If you'd rather have `hair-mist-*` file names, rename them in
   Cloudinary first and give me the new URLs. Recommended: keep the names.
   Nobody sees them, and the alt text already says Hair Mist.
3. **Sales ledger (D4): relabel the 6 rows** to `hair-mist` / "Hair Mist" so
   Finance groups all hair-mist sales together. It's the same products, already
   sold as hair mists under the new slugs. Recommended: yes. *Your call: this
   edits a historical sales record (labels only, no amounts).*
4. **Drop the dead enum values** (D5–D7) by recreating both types inside one
   transaction: create the new type, `ALTER COLUMN … TYPE … USING ::text::`,
   drop the old one, rebuild the trigger function without the dead branches,
   rebuild any dependent index or view, and re-grant. Recommended: yes. It
   removes the last place where "Room Spray" can still be chosen.
5. **Open bags.** The cart in `localStorage` stores `Product.id`. A visitor
   who has a hair mist in the bag right now loses that one line once (an unknown
   ID is dropped, never charged). Accepted: low traffic, and nothing breaks.
6. **Timing: before the Merchant feed goes live.** The feed sends `Product.id` as
   the Google item ID (`src/lib/merchant/product.ts:212`), and
   `feat/google-merchant` is not deployed yet. Renaming now means Google
   never sees a `*-room-spray` ID.
7. **Branch** `chore/hair-mist-ids` from `feat/google-merchant` (next migration
   number is 0093). Commit locally and push only on your OK.

**Out of scope, raised for a decision:** the body-mist SKUs still encode old
sizes: `KHEM-BOD-ONX-200`, `KHEM-BOD-SUN-150`, `KHEM-BOD-IVO-150` and
`KHEM-BOD-sil-150` (lowercase). All four are 100 ml. The Merchant feed sends
the SKU as MPN. I can include `KHEM-BOD-ONX-100` and so on in 0093 if you want.
Ledger rows keep the SKU they were sold under.

## Files likely to change

- `supabase/sql/0093_hair_mist_ids.sql` (new)
- `supabase/README.md` (0093 entry)
- `supabase/seed/catalog.json` (via `npm run db:dump`, `costInCents` kept out
  as before)
- Comment-only edits in the `src/` files listed under Code
- `src/lib/product-types.ts` comment (the enum no longer holds `ROOM_SPRAY`)
- `README.md:24`
- The two `src/docs/` briefs (superseded note)

## Implementation requirements — `0093_hair_mist_ids.sql`

One transaction, idempotent (each step guarded by `where id = '<old>'` /
`if exists`):

1. `update "Product" set id = replace(id, '-room-spray', '-hair-mist') where id like '%-room-spray'`.
2. `update "Collection" set id = 'hair-mist' where id = 'room-spray'`.
3. `update "ProductImage" set id = "productSlug" || '-image-0'` for the 8
   Gemstone-named mist image IDs, guarded so it never collides.
4. Replace the version segment of the 12 hair-mist image URLs and the Hair Mist
   collection `bannerUrl` / `cardUrl`, using an explicit old→new map (no regex
   guessing).
5. (If decision 3 is approved) relabel `order_item_sales_ledger` rows where
   `collectionSlug = 'room-spray'`.
6. (If decision 4 is approved) recreate `"ProductType"` without `ROOM_SPRAY`
   and `"CollectionKind"` without `HOME`. Before writing, list the dependants
   with `pg_depend` (columns, indexes `collection_kind_idx` /
   `product_product_type_idx`, views, functions) and rebuild exactly those.
   Rebuild `product_type_matches_kind()` with the 0084 rules minus the dead
   branches.
7. Rebuild the publishable key's per-column `"Product"` grant (as 0092 does),
   since a type change can drop column privileges.
8. `notify pgrst, 'reload schema';`

Then `npm run db:dump`, update the comments, README and seed, and run
`npm run embed` only if `search_document` changed (it shouldn't).

## Security requirements

- Write to production only after your OK, via `KHEM_MIGRATE_CONFIRM=<host> npm run db:migrate`
  (which records the migration and reloads PostgREST).
- `costInCents` stays out of the anon grant and out of the seed export.
- No secrets in the migration, the prompt or commits.

## Acceptance criteria

- `select id from "Product" where id ~ 'room'` → 0 rows. The same holds for
  `"Collection"`, and `select id from "ProductImage" where id ~ 'amber|lapis|opal|turquoise|room'` → 0 rows.
- `enum_range(null::"ProductType")` has no `ROOM_SPRAY`, and `"CollectionKind"`
  has no `HOME`. The trigger still blocks a HAIR_MIST in a FRAGRANCE collection.
- `has_column_privilege('anon','"Product"','costInCents','select')` → false.
  Any other column → true.
- `/collections/hair-mist`, the four `/ritual/*-hair-mist` pages,
  `/collections/body-care`, `/collections/body-mist`, search and the cart all
  render. The hair-mist photos show the HAIR MIST bottle and box, and the
  image URLs carry the new `v…`.
- The old URLs `/collections/room-spray` and `/ritual/onyx-night-room-spray`
  still redirect.
- `/feeds/google-merchant.xml` lists the hair mists as `<g:id>onyx-night-hair-mist</g:id>` etc.
- Admin → Products opens and saves a hair mist. Finance groups all hair-mist
  sales under Hair Mist (if decision 3).
- `grep -rniE "room[ _-]?spray|home[ _-]?fragrance" src README.md` only hits
  intentional history notes.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm test` (merchant-feed,
product-type-label, scent-profile-membership), the verification queries in the
migration footer, and a local `npm run dev` walk of the pages above (EN + AR,
mobile + desktop).

## Manual test steps (after implementation)

1. Open `/collections/hair-mist`. The cards show the black HAIR MIST bottle.
2. Open each `/ritual/<name>-hair-mist`. All three gallery photos are the new
   bottle and box (no "ROOM SPRAY" text). Hard-refresh once.
3. `/ar/collections/hair-mist`: same as step 1, in Arabic.
4. Add a hair mist to the bag, open `/cart`, and go to checkout (stop before
   paying).
5. Visit `/collections/room-spray`. It lands on `/collections/hair-mist`.
6. Admin → Products → a hair mist → save without changes. No error.
7. Admin → Finance / Sales → by collection. One Hair Mist row, no Room Spray.
8. After deploy: `curl -s https://khemperfumes.com/feeds/google-merchant.xml | grep hair-mist`.

## Outcome (2026-12-13)

- `0093_hair_mist_ids.sql` rehearsed twice on production inside a rolled-back
  transaction. The first rehearsals surfaced two more dependants of the enums:
  the `UPDATE OF` column lists of the `product_type_matches_kind` and
  `category_kind_cascade` triggers, and the overload
  `related_products(text, int, "CollectionKind"[])`. All three are now dropped
  and recreated verbatim. **Applied** with `npm run db:migrate`, which also
  recorded 0092 (idempotent re-run). PostgREST was reloaded.
- Verified through the publishable key: the mists' ids, SKUs (`…-100`) and
  photo URLs (24 WebP) are as specified, the Hair Mist collection id and
  banner/card are new, and `costInCents` still answers 401. Anonymous
  ScentProfileProduct reads are 47 before and after, `related_products` returns
  the same rows, and the type rule still rejects a hair mist in Signature.
- Seed refreshed with `npm run db:dump`. `costInCents` was restored to the
  committed values, so no new cost data entered git.
- Comments that described the present were updated. History notes stay. The
  `README.md` line and the two `src/docs` briefs were marked superseded.
- Checks: `tsc` clean, `eslint` clean,
  `npx tsx --conditions=react-server --test scripts/*.test.ts` 123/123. Local
  dev: the hair-mist and body-mist pages (EN and AR) render the new WebP files,
  `/collections/room-spray` returns 308, and the Merchant feed shows the body
  mists with the new SKUs and images.
- **Open, owner's call:** all four hair mists have `excludeFromShopping = true`
  (set before this task; 0093 doesn't touch it), so they are not in the
  Merchant feed. Untick "Hide from Google Shopping" in Admin → Products if they
  should be advertised.
