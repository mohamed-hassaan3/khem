# Room Spray becomes Hair Mist, under Body Care (Phase 1 of 2)

> Status: **approved 2026-12-03 — code done; 0083 applied; 0084 rehearsed, waits for deploy.**
>
> Not in this phase: the product-card redesign (v2 — "what it is" line, families
> with colour dots, frosted turn / add buttons) belongs to Phase 2 with the new
> product page.
> Phase 2 (`prompts/pdp-materials-story.md`, written after this one ships) builds
> the new product page and the CMS fields that feed it (film per product, three
> materials, bottle cut-out, reviews block). This file changes the catalogue only.

## 1. Goal

The four Room Spray products stop being home fragrance and become **Hair Mist**,
sold under **Body Care** beside Body Mist. Same four names, same photographs,
new size, new type, new wording in English and Arabic. Home Fragrance disappears
from the storefront. Body Mist also moves from 200 ml to 100 ml.

Owner's instructions (3 Dec 2026), verbatim intent:

- A. Room Spray → Hair Mist.
- B. Sizes 200 ml → 100 ml (Hair Mist **and** Body Mist).
- C. Every story / description / label that talks about a room spray now talks
  about a hair mist.
- D. Hair Mist sits under the Body Care category.
- Owner authorises Claude to change the **production** database for this (the
  `.env.local` database is production). Everything is done by a migration file,
  never by hand in the SQL editor, so it is reviewable and repeatable.
- After the change: Claude tests and audits everything, then reports to the owner.

Also confirmed: oils are from a certified natural-oil supplier in Grasse; the
supplier **must never be named** anywhere in the app, code comments included.

## 2. Skills read

- `AGENTS.md` (§8 revalidation, §9 migrations + PostgREST reload, §10 admin auth)
- `.agents/skills/supabase` — migrations, schema cache
- `node_modules/next/dist/docs/` — `redirects()` in `next.config.ts`

## 3. Existing code and data inspected (read-only, 3 Dec 2026)

**Database (production)**

| What | Today |
|---|---|
| `"Collection"` `room-spray` | name Room Spray / بخّاخ الغرفة, kind `HOME`, category `home-fragrance`, banner + card are "a dim interior lit by a single flame" |
| `"Category"` `home-fragrance` | enabled; holds only `room-spray` |
| `"Product"` ×4 `*-room-spray` | type `ROOM_SPRAY`, 200 ml, EGP 490, SKU `KHEM-HOM-…-200`, subtitle "Five pumps · One atmosphere", format "Room Spray", description + story (EN + AR) all about rooms |
| `"Product"` ×4 `*-body-mist` | type `BODY_MIST`, 200 ml, EGP 390 |
| `"ProductType"` enum | `BODY_MIST, ROOM_SPRAY, PERFUME, GIFT, BOX, ANTIQUE, DECORATIVE` — **no `HAIR_MIST`** |
| `product_type_matches_kind()` trigger (`0052`) | `ROOM_SPRAY` must be in a `HOME` collection; volume required for `PERFUME, BODY_MIST, ROOM_SPRAY` |
| References to room-spray products | 6 order items, 16 `ScentProfileProduct` rows, 11 `IngredientUsage` rows, 1 `promotion_collections` row on `room-spray`, `NavLink` `nav-home-fragrance` |
| Foreign keys on `Product.slug` | all `ON UPDATE CASCADE` **except** `ScentProfileProduct_productSlug_fkey` (no action → would block a slug rename) |
| `search_document` | generated column; `0073` clears `embedding` when it changes → `npm run embed` needed after |

**Code that hard-wires Room Spray / Home Fragrance**

- `src/lib/product-types.ts` — `PRODUCT_TYPE_VALUES`, labels, `isScentItem`, `VOLUME_BEARING_TYPES`, `RangeProductType`, `ProductTypeSlug`, `PRODUCT_TYPES` (room-spray → home-fragrance, `copyKey`/`navKey` `roomSpray`)
- `src/actions/admin/shared.ts:270`, `src/schemas/admin.ts:685` — error copy
- `src/lib/admin/sku.ts` — `"room-spray": "HOM"`
- `src/lib/admin/ingredient-product-groups.ts`, `src/components/admin/IngredientProductsPanel.tsx`, `src/lib/ingredient-found-in.ts` — "Room Sprays" group / order
- `src/lib/i18n/dictionaries/en.ts` + `ar.ts` — `roomSpray` nav item, `collections.productTypes.roomSpray` page copy + SEO, `productTypes.ROOM_SPRAY` label, `/ritual` intro ("every mist and every room spray")
- `src/constants/navigation-pages.ts` — `RANGES.HOME`
- `src/components/admin/ProductForm.tsx` — hints naming Room Spray
- `next.config.ts` — `redirects()` built from `MOVED_CATEGORY_PATHS`
- `src/lib/admin/revalidate.ts` — `revalidateCollection`, `revalidateCategory`, `revalidateProduct`, `revalidateNavigation`

## 4. Decisions

**Confirmed by the owner on 2026-12-03:** keep current stock counts (§4.5); the
promotion moves to Hair Mist (§4.7); new SKUs (§4.3); Home Fragrance disabled,
not deleted (§4.6); images replaced by the owner later in admin (§4.8); wording
written from the matching perfume's notes (§4.9, Appendix A). Prices unchanged
(§4.4) — not contested.

1. **New type `HAIR_MIST`**, not a relabelled `ROOM_SPRAY`. A hair mist is a body
   product; the trigger must accept it in a `BODY` collection. `ROOM_SPRAY` stays
   in the enum (Postgres cannot drop enum values safely) but leaves the admin
   type picker and the range table.
2. **Slugs change**, with permanent (308) redirects so no link or Google result
   breaks:
   - `/collections/room-spray` → `/collections/hair-mist`
   - `/collections/home-fragrance` → `/collections/body-care`
   - `/ritual/<name>-room-spray` → `/ritual/<name>-hair-mist` (×4)
   - each of the above also under `/ar`.
   Past orders keep working: `OrderItem` follows the rename (`ON UPDATE CASCADE`).
3. **SKU** `KHEM-HOM-XXX-200` → `KHEM-HAI-XXX-100`; Body Mist SKUs untouched.
4. **Prices unchanged**: Hair Mist EGP 490, Body Mist EGP 390.
5. **Stock counts unchanged** (57–60 each) — confirmed: the units are hair mists.
6. **Home Fragrance is removed** (owner, 2026-12-03, revising the earlier
   "disable"): the category row and its nav link are deleted in 0084 (both in
   the snapshot); every storefront and admin string naming it is gone. The
   `HOME` value stays in the `CollectionKind` enum and in the TypeScript union
   for now — removing it from the code before 0084 runs would break the window
   between deploy and migration. **Follow-up after 0084:** drop `HOME` from the
   code paths (`CategoryView`, `productHref`, ritual eyebrow, kind labels).
11. **Temple Hearth gift set** contains two Signature perfumes only — Onyx
    Night 100 ml and Sunlit Citrine 100 ml (owner, 2026-12-03). 0084 rewrites
    its description, format, contents list (EN + AR) and the Arabic photo
    description; ⚠ the photograph itself may still show the old contents.
12. Left as history: `order_item_sales_ledger` (5 past sales recorded under
    "Room Spray") and `schema_migrations` file names.
7. **The active promotion on `room-spray`** follows the collection to
   `hair-mist` (cascade) — confirmed.
8. **Banner + card images** for the Hair Mist collection: the current ones show a
   candle-lit room. Until the owner uploads new ones in admin, the collection
   uses the Onyx Night hair mist product photograph. (The bottle photographs still
   read "ROOM SPRAY" on the label — new photography needed; out of scope here.)
9. **Hair Mist wording** is written from the notes of the matching Signature Eau
   de Parfum (Onyx Night → frankincense / black oud / amber, etc.), because the
   old room-spray copy named accords that do not match the product names. Draft
   in Appendix A — owner approves or edits before it is applied.
10. **Body Mist copy is left as it is** apart from the size, except the collection
    subdescription, which wrongly says "Gemstone accords… skin and hair".

## 5. Files likely to change

```
supabase/sql/0083_hair_mist_type.sql          (new — enum value only)
supabase/sql/0084_hair_mist_range.sql         (new — trigger, FK, data)
scripts/backup-hair-mist-rows.ts              (new — JSON snapshot before 0084)
src/lib/product-types.ts
src/lib/admin/sku.ts
src/lib/admin/ingredient-product-groups.ts
src/lib/ingredient-found-in.ts
src/components/admin/IngredientProductsPanel.tsx
src/components/admin/ProductForm.tsx
src/actions/admin/shared.ts
src/schemas/admin.ts
src/lib/i18n/dictionaries/en.ts
src/lib/i18n/dictionaries/ar.ts
src/constants/navigation-pages.ts             (only if the disabled category still renders)
next.config.ts                                (MOVED_CATEGORY_PATHS)
```

## 6. Implementation requirements

### 6.1 Migration `0083_hair_mist_type.sql`

`alter type public."ProductType" add value if not exists 'HAIR_MIST';`
Its own file: a new enum value cannot be used in the transaction that adds it.

### 6.2 Migration `0084_hair_mist_range.sql` (one transaction)

1. Replace `product_type_matches_kind()`: `HAIR_MIST` joins the volume-bearing
   types and must sit in a `BODY` collection; `ROOM_SPRAY` rule unchanged.
2. Re-create `ScentProfileProduct_productSlug_fkey` with `ON UPDATE CASCADE`
   (keep `ON DELETE CASCADE`).
3. Collection: `room-spray` → slug `hair-mist`, name "Hair Mist" / "بخّاخ الشعر",
   kind `BODY`, `categorySlug` `body-care`, sortOrder after `body-mist`,
   description / subdescription EN + AR from Appendix A, banner/card per §4.8.
4. Products ×4: slug `*-room-spray` → `*-hair-mist`, `productType` `HAIR_MIST`,
   `volumeMl` 100, SKU per §4.3, `subtitle`, `format`, `description`, `story`
   and their `_ar` twins from Appendix A. Names unchanged.
5. Body Mist ×4: `volumeMl` 100. Collection subdescription EN + AR per Appendix A.
6. `IngredientUsage` rows of the four products: `name` → the product name
   (today some read "Opal" / "Amber").
7. Category `home-fragrance`: `isEnabled = false`; `NavLink`
   `nav-home-fragrance`: hidden from nav and footer.
8. Every statement guarded (`where slug = '…'`) so re-running is a no-op.
9. A `-- rollback` block at the bottom (commented) that reverses 3–7 from the
   backup.

`npm run db:migrate` applies both and reloads the PostgREST cache (§9).

### 6.3 Code

- `product-types.ts`: add `HAIR_MIST` to values, labels ("Hair Mist"),
  `isScentItem`, `VOLUME_BEARING_TYPES`, `RangeProductType`; `ProductTypeSlug`
  becomes `"body-mist" | "hair-mist"`; `PRODUCT_TYPES` entry
  `{ slug: "hair-mist", value: "HAIR_MIST", parentKind: "BODY", parentSlug: "body-care", copyKey: "hairMist", navKey: "hairMist" }`
  replaces the room-spray entry. Admin type picker no longer offers `ROOM_SPRAY`
  for new products, but a stored `ROOM_SPRAY` still renders (no crash on legacy).
- Dictionaries EN + AR: `hairMist` nav item, page copy and SEO
  (title "Hair Mist", description from Appendix A), `productTypes.HAIR_MIST`
  ("Hair Mist" / "بخّاخ الشعر"); `/ritual` intro → "every body mist and hair
  mist"; remove the room-spray copy that nothing reads any more.
- `sku.ts`: `"hair-mist": "HAI"`. Ingredient groups: "Hair Mists".
- Admin error copy: "A Body Mist or Hair Mist is sold from Body Care."
- `next.config.ts`: add the moves in §4.2 to `MOVED_CATEGORY_PATHS` (or a sibling
  list for product paths) so they answer 308 before rendering.
- No `any`; no new dependencies.

### 6.4 Order of operations on production (it is a live shop)

1. Back up: `scripts/backup-hair-mist-rows.ts` writes every row 0084 touches to
   `scratch` JSON (git-ignored, not committed).
2. Apply `0083` (harmless to the running site).
3. Commit the code; owner pushes and deploys to the VPS — the new code reads both
   old and new data.
4. Apply `0084`.
5. Freshness: re-save, in admin, the Hair Mist collection, the Body Care
   category and each hair mist (each save calls `revalidate.ts`), or restart
   the one PM2 process — whichever the deploy runbook prefers.
6. `npm run embed` to rebuild the four search embeddings.

Until step 3 is live, step 4 must not run.

## 7. Security requirements

- No change to admin auth. Admin actions keep `requireAdmin()` first.
- Migrations only; no ad-hoc SQL against production.
- The supplier is never named (code, comments, copy, commit messages).
- Backup JSON stays out of git.
- No test admin email copied anywhere tracked.

## 8. Acceptance criteria

- `/collections/body-care` shows Body Mist and Hair Mist; no Home Fragrance in
  nav, footer, mega-menu, sitemap or `/collections`.
- `/collections/hair-mist` lists 4 hair mists at 100 ml, EGP 490, EN and AR.
- Each `/ritual/*-hair-mist` shows the new subtitle, format, description, story;
  none mention a room, "pumps", or "atmosphere".
- Old URLs answer 308 to the new ones (EN + AR).
- Body Mists show 100 ml.
- Admin: the four products open, save, and show type Hair Mist; saving one with
  a `HOME` collection is refused with the new message.
- Past orders containing a former room spray still open in admin and in the
  customer's account.
- Search for "hair mist" / "بخاخ الشعر" finds the four products.
- `grep -ri "room spray\|room-spray"` in `src/` finds only migration history
  comments and the redirect list.

## 9. Checks to run

`npx tsc --noEmit` · `npm run lint` · `npm run build` · `npm run db:verify` ·
the SQL in §3 re-run to confirm every count moved.

## 10. Manual test steps (after deploy)

1. Open `/collections/body-care` → two chapters, Body Mist and Hair Mist.
2. Open `/collections/room-spray` → lands on `/collections/hair-mist`.
3. Open `/ar/collections/home-fragrance` → lands on `/ar/collections/body-care`.
4. Open a hair mist → 100 ml, EGP 490, hair wording; switch to Arabic, same.
5. Add a hair mist to the bag → bag and checkout show "Hair Mist · 100 ml".
6. Admin → Products → a hair mist → type "Hair Mist", collection "Hair Mist",
   save without changes → saves.
7. Admin → Orders → an old order with a room spray → opens, line shows the
   product.
8. Header menu (desktop + phone) → no Home Fragrance.
9. Search "hair" → four hair mists.

## Appendix A — wording (draft for owner approval)

Format: **Hair Mist** / **رذاذ للشعر**.
Subtitle (all four): **Carried in the hair · Light · Everyday** /
**يرافق الشعر · خفيف · ليومك**

**Collection — Hair Mist / بخّاخ الشعر**
- description: The KHEM accords, made for the hair. Lighter than the perfume, a
  hair mist moves when you move and leaves the scent where you have been.
  / أكوردات كِيم مصنوعة للشعر. أخفّ من العطر، يتحرّك رذاذ الشعر مع حركتك
  ويترك العطر حيث مررت.
- subdescription: The four Signature accords for the hair, worn alone or over
  their matching eau de parfum. / أكوردات Signature الأربعة للشعر، تُرتدى وحدها
  أو فوق ماء العطر المطابق لها.

**Body Mist collection — subdescription only**
- Light Signature accords for the skin, worn alone or layered beneath their
  matching fragrance. / أكوردات Signature الخفيفة للبشرة، تُرتدى وحدها أو تحت
  عطرها المطابق.

**Onyx Night Hair Mist**
- description: The ONYX NIGHT accord made for the hair: frankincense, black oud
  and amber, lighter than the eau de parfum. Misted over brushed hair, it moves
  when you move and leaves the incense where you have been.
  / أكورد ONYX NIGHT مصنوع للشعر: اللبان والعود الأسود والعنبر، أخفّ من ماء
  العطر. يُرذّ على الشعر بعد تمشيطه، فيتحرّك معك ويترك أثر البخور حيث مررت.
- story: Hair holds scent longer than skin and gives it back every time it
  moves. The hair mist carries the same frankincense and black oud as the eau de
  parfum, loosened so it sits lightly. Mist it from arm's length over dry,
  brushed hair, and wear the perfume of the same name on the skin beneath it.
  / يحتفظ الشعر بالعطر أطول من البشرة، ويعيده مع كل حركة. يحمل رذاذ الشعر
  اللبان والعود الأسود ذاتهما في ماء العطر، بتركيز أخفّ يستقرّ برفق. رُذّه من
  مسافة ذراع على شعر جاف ممشّط، وضع العطر الذي يحمل الاسم نفسه على البشرة تحته.

**Ivory Temple Hair Mist**
- description: The IVORY TEMPLE accord made for the hair: solar musk, saffron
  and jasmine sambac over white amber. Bright and warm, it catches the morning
  light every time the hair moves.
  / أكورد IVORY TEMPLE مصنوع للشعر: المسك الشمسي والزعفران والياسمين السامباك
  فوق العنبر الأبيض. مشرق ودافئ، يلتقط ضوء الصباح مع كل حركة للشعر.
- story: Ivory Temple was composed for the first light on the temple stone. In
  the hair it becomes a trail rather than a presence: solar musk and jasmine
  lifted each time the head turns, white amber settling underneath. Mist it
  after styling, over the eau de parfum, for a day that begins early and ends
  late.
  / رُكِّب IVORY TEMPLE لأول ضوء يلامس حجر المعبد. وفي الشعر يصير أثراً لا
  حضوراً: مسك شمسي وياسمين يرتفعان مع كل التفاتة، وعنبر أبيض يستقرّ تحتهما.
  رُذّه بعد تصفيف الشعر، فوق ماء العطر، ليوم يبدأ مبكراً وينتهي متأخراً.

**Silk Serenity Hair Mist**
- description: The SILK SERENITY accord made for the hair: white lotus, water
  lily and white musk. Clean and cool, the lightest way to wear the accord, and
  the one for warm days.
  / أكورد SILK SERENITY مصنوع للشعر: اللوتس الأبيض وزنبق الماء والمسك الأبيض.
  نقيّ وبارد، وهو أخفّ طريقة لارتداء الأكورد، والأنسب للأيام الدافئة.
- story: The lotus closes at night and opens again with the sun; Silk Serenity
  keeps that freshness. In the hair, white lotus and water lily read as
  something just washed, with white musk holding them close. Mist it over dry
  hair after the shower or the sea, and again whenever you let your hair down.
  / يُغلق اللوتس ليلاً ويتفتّح مع الشمس، وSILK SERENITY يحتفظ بهذه النضارة. في
  الشعر يبدو اللوتس الأبيض وزنبق الماء كشيء اغتُسل للتوّ، والمسك الأبيض يبقيهما
  قريبين. رُذّه على شعر جاف بعد الاستحمام أو البحر، وجدّده كلما أرخيت شعرك.

**Sunlit Citrine Hair Mist**
- description: The SUNLIT CITRINE accord made for the hair: golden amber, pink
  pepper and saffron over tonka bean. Warm and luminous, it moves with you
  through the day.
  / أكورد SUNLIT CITRINE مصنوع للشعر: العنبر الذهبي والفلفل الوردي والزعفران
  فوق حبة التونكا. دافئ ومضيء، يتحرّك معك طوال اليوم.
- story: Sunlit Citrine is the season's first light on resin. In the hair,
  golden amber and pink pepper rise first; saffron and orris give it its glow,
  and tonka keeps it warm into the evening. Mist it over brushed hair and wear
  the eau de parfum of the same name on the skin.
  / SUNLIT CITRINE هو أول ضوء للموسم على الراتنج. في الشعر يرتفع العنبر الذهبي
  والفلفل الوردي أولاً، ويمنحه الزعفران والسوسن توهّجه، وتُبقيه حبة التونكا
  دافئاً حتى المساء. رُذّه على شعر ممشّط، وضع ماء العطر الذي يحمل الاسم نفسه
  على البشرة.
