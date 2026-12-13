# Mist pages = perfume pages; "Ships within 36 hours"

Branch: `feat/ritual-pdp-parity`, cut from `chore/hair-mist-ids` (c3994be), because
that branch's mist cleanup is not in `main` yet. Merge order: google-merchant →
hair-mist-ids → this.

## Goal

1. **Bottle cut-out in the bottom bar for mists.** `/ritual/[slug]` never passes
   `bottleCutout` to `<ProductPurchase>`, and the admin hides the
   "Story & media" editor, where the cut-out is uploaded, unless the collection
   kind is `FRAGRANCE`. Today no mist can have one.
2. **The mist page looks like the perfume page.** The ritual page was last
   matched to the perfume page in `prompts/ritual-detail-page-parity.md`. The
   perfume page has since gained sections that the ritual page never got: the
   delivery and returns row, the scent family, the story chapters, the rating
   in the buy block, and the new layout. The mist page also still says that mists
   have no pyramid, but four of the eight mists now store notes.
3. **Treat mists as perfumes in the admin.** The product form already shows
   notes and scent families for mists (`isScentItem()` counts `BODY`). The one
   remaining gap is the Story & media section: open it to `BODY` and change its
   perfume-only wording.
4. **"Ships within 48 hours" → "Ships within 36 hours"** under the price, in
   English and Arabic.

## Skills read

- `node_modules/next/dist/docs/`: Server Components, ISR / `generateStaticParams`.
- `.agents/skills/supabase`: read-only checks of the live data (no writes).

## Existing code inspected

| File | Finding |
| :--- | :--- |
| `src/app/[locale]/perfume/[slug]/page.tsx` | The target layout: buy block (rating + cut-out), Pyramid + Scent family, Ingredients accordion (only when there are no materials), Delivery & returns accordion, ChapterBar, StoryBand, Materials, Film, Ritual trio, Reviews, Oils, Related. |
| `src/app/[locale]/ritual/[slug]/page.tsx` | Old two-column layout, extra "The Ritual" eyebrow, no rating, no cut-out, no pyramid, no scent family, no delivery row, no chapters. |
| `src/app/[locale]/admin/products/[slug]/page.tsx` | Story & media is gated on `collection?.kind === "FRAGRANCE"`. |
| `src/actions/admin/story.ts` | `saveProductStory` has no kind gate and revalidates by the product's own kind, so `/ritual/<slug>` is refreshed already (`revalidate.ts:398`). |
| `src/components/admin/ProductStoryEditor.tsx` | Wording says "perfume" (e.g. "This perfume's line about it"). |
| `src/services/product-story.ts` | `getProductStory(slug)` has no kind restriction. `getRitualCompanions(name)` finds only the mists that share a name. A mist page also needs the perfume with that name. |
| `src/components/ecommerce/ProductPyramid.tsx`, `ProductScentProfile.tsx` | Both render nothing when they are empty, so mists without notes or families are safe. |
| `src/lib/i18n/dictionaries/{en,ar}.ts` | `product.inStock` holds the "48 hours" text. `ritual.eyebrow` is used only by the ritual page. |
| `src/lib/merchant/policy.ts` | `DELIVERY_MAX_DAYS = 3` ("Delivered within 3 days" in the Delivery & returns row and the Google feed). No handling time is declared. |

Live DB (read-only):
- 8 mists. Notes on 4 (onyx-night-body, silk-serenity-body/hair, sunlit-citrine-body). **Empty**
  on onyx-night-hair, ivory-temple-hair, ivory-temple-body and sunlit-citrine-hair.
- 22 scent-family rows across the mists.
- No mist has a cut-out, a film or materials.
- Every mist has a perfume with the same name (Onyx Night, Silk Serenity, Ivory Temple, Sunlit Citrine).

## Decisions

- **One shared body, two routes.** Move the perfume page's data loading and JSX into
  `src/components/product/ProductDetail.tsx` (a server component). Both
  `/perfume/[slug]` and `/ritual/[slug]` render it, so the two pages cannot
  drift apart again. The routes keep their own query (`getProductBySlug` or
  `getRitualProductBySlug`), metadata, `generateStaticParams` and `revalidate`.
  The URL scoping stays exactly as it is. The perfume page's output stays the same.
- Per-kind inputs: `kind: "FRAGRANCE" | "BODY"`, which sets the path prefix, the
  JSON-LD `collectionKind`, the related kinds (`RITUAL_RELATED_KINDS` for BODY)
  and which product fills the "wear" slot of the ritual trio.
- **Ritual trio on a mist page:** Wear = the perfume with the same name, Layer =
  body mist, Carry = hair mist. The page's own mist is one of the three, as the
  perfume is on its own page. `getRitualCompanions` also returns `perfume`
  (the `PERFUME` product with that name). The perfume page ignores the new field.
- **Drop the "The Ritual" eyebrow** above the buy block. The perfume page has
  none, and "The Ritual / Body Mist Collection" was two eyebrows stacked. Remove
  `ritual.eyebrow` from both dictionaries. `ritual.meta` stays.
- The page title keeps the range ("Onyx Night Body Mist"). That is unchanged.
- The "48 hours" in the returns policy ("tell us within 48 hours of delivery" for a
  damaged parcel) is a claim window, not a delivery promise. **Left alone.**

## Files likely to change

- `src/components/product/ProductDetail.tsx` (new)
- `src/app/[locale]/perfume/[slug]/page.tsx` (now a thin wrapper)
- `src/app/[locale]/ritual/[slug]/page.tsx` (now a thin wrapper)
- `src/services/product-story.ts` (`getRitualCompanions` + `perfume`)
- `src/app/[locale]/admin/products/[slug]/page.tsx` (gate → FRAGRANCE or BODY; wording)
- `src/components/admin/ProductStoryEditor.tsx` (wording only)
- `src/lib/i18n/dictionaries/en.ts`, `ar.ts` (`inStock` → 36; remove `ritual.eyebrow`)

No migration, no schema change, no DB writes.

## Implementation requirements

- The perfume page renders the same sections in the same order as today. The
  refactor is a pure move.
- Every optional chapter still hides itself when empty, and the ChapterBar lists
  only the chapters that render.
- The ritual trio appears only when at least two of the three products exist and the
  current product has a primary image (same rule as now).
- Strict TS, no `any`. Server/client boundaries are unchanged (all new code is server).
- Arabic: `"متوفر. يُشحن خلال 36 ساعة"`.

## Security

The admin story action already calls `requireAdmin()` first and validates with Zod.
Widening the page gate to BODY widens nothing on the server. The slug stays
matched only against stored rows.

## Acceptance criteria

- `/ritual/onyx-night-body-mist` has the same structure as `/perfume/onyx-night`:
  rating by the eyebrow, Fragrance Pyramid, Scent family, Delivery & returns,
  chapter bar, story band, the Wear/Layer/Carry trio, reviews, oils, related.
- `/ritual/onyx-night-hair-mist` (no notes): no empty pyramid; everything else present.
- Admin → a mist product shows "Story & media". Uploading a cut-out puts the bottle
  in the mist page's bottom bar.
- Under the price: "In stock. Ships within 36 hours" / "متوفر. يُشحن خلال 36 ساعة".
- `/perfume/*` looks unchanged. `/perfume/<mist-slug>` and `/ritual/<perfume-slug>` still 404.

## Checks

`npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Manual test steps

1. `npm run dev`, then open `/perfume/onyx-night` and `/ritual/onyx-night-body-mist` side by side.
2. Scroll both: same sections; on the mist page the trio shows the perfume plus both mists.
3. Open `/ritual/ivory-temple-hair-mist`: no pyramid, no blank gap.
4. Check the line under the price on both pages and on `/ar/...`.
5. Admin → Products → Onyx Night Body Mist → Story & media → upload a transparent PNG
   cut-out → save → reload the mist page → scroll until the bottom bar shows the bottle.
6. `/perfume/onyx-night-body-mist` → 404.

## Owner follow-ups (not code)

- Upload a cut-out for each mist (none exist yet).
- Add notes to the four mists that have none, so their pyramid appears.

## Outcome (2026-12-13)

Owner's answers changed three points of the plan:
- The under-price line is **"In stock. Delivered within 3 days"** (Arabic "متوفر. يصل خلال 3 أيام"),
  interpolated from `DELIVERY_MAX_DAYS`, so it matches the Delivery & returns row and the Merchant feed. It no longer says 36 hours.
- The returns policy's 48-hour damage window is the owner's separate task. Untouched here.
- Data, in `0094_bottle_cutouts_and_mist_notes.sql` (applied to production, then `npm run embed`: 4 products re-embedded):
  - The owner supplied 22 Cloudinary cut-outs; 21 were set, covering all 14 perfumes and 7 mists.
  - **ivory-temple-hair-mist was skipped**: its file's label still reads "ROOM SPRAY · vaporisateur d'ambiance". Upload a corrected one in
    Admin → Story & media. → The owner re-exported it with the Hair Mist label; set by
    `0095_ivory_temple_hair_mist_cutout.sql` (applied 2026-12-13). All 22 products now have a cut-out.
  - Every mist now carries its perfume's six note columns (EN + AR).
    Scent families already matched.

Checks: `tsc` clean, eslint clean on the changed files, node tests 99/100.
The one failure is `scripts/merchant-feed.test.ts`, which already failed before this change: it imports a `server-only` module.
In dev, `/ritual/*` has the pyramid, scent family, delivery row, chapters, the trio (perfume + both mists) and the bottle in the bar.
`/perfume/<mist>` and `/ritual/<perfume>` 404.
`supabase/seed/catalog.json` refreshed; it also picks up 22 `costInCents` values edited in the admin since the last dump.
