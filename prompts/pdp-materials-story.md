# Phase 2 — the perfume page as a story of its materials, the product card v2, and the CMS behind them

> Status: **approved 2026-12-04** (with Stage 0 added the same day). Building.
> Phase 1 (`prompts/hair-mist-under-body-care.md`) is shipped.
> Visual reference: mockup "KHEM Collection Journeys",
> https://claude.ai/artifact/XLqKWE6zEtfefSzfrV1Pqi — tabs **Product · Onyx Night**
> and **Product card** (version 7). Approved by the owner in conversation
> 2026-12-03/04.

## 1. Goal

Turn `/perfume/[slug]` from a buy block with folded rows into a page a visitor
travels through — the perfume first, then its story, its three materials, its
film, how to wear it, what others say, and the natural oils it is made from —
and give the owner admin control over every new piece of content. Redraw the
product card used in every grid. Nothing about price, stock, checkout, auth or
order logic changes.

## 2. Skills read

- `AGENTS.md` (§2–3 design, §8 revalidation, §9 migrations + PostgREST reload,
  §10 admin auth, §12 checklist)
- `.agents/skills/supabase` — migration, RLS, schema cache
- `node_modules/next/dist/docs/` — Server/Client boundaries, `next/image`,
  route segment caching

## 3. Existing code and data inspected

- `src/app/[locale]/perfume/[slug]/page.tsx` (252 lines): breadcrumb → 2-col
  gallery + `ProductPurchase` → `ProductPyramid` + `ProductScentProfile` →
  accordions (`ProductStory`, `ProductIngredients`, `DeliveryReturnsNote`) →
  `ProductComments` → `RelatedProducts`.
- `ProductGallery` — scroll-snap track + thumbnails, all `ProductImage` rows
  (Onyx Night has 4: hero, ingredients, lifestyle, package).
- `StickyPurchaseBar` — already follows the visitor; centred panel, no
  thumbnail, `inert` when hidden.
- `ProductComments` / `RatingSummary` / `CommentRow` — `product_comment`
  (author_name, body, rating, images, is_published).
- `ProductIngredients` — derived from `Ingredient` → `IngredientUsage`, one
  provenance line each. `Ingredient` (9 rows, all with `imageUrl`,
  `latinName`, `origin`, EN + AR).
- `src/lib/video-url.ts` — Cloudinary film helpers (`isCloudinaryVideo`,
  `videoSources`, `firstFramePoster`, `MAX_FILM_SECONDS = 20`), already used
  by the home hero.
- `ProductCard` (233 lines) — collection eyebrow, name, notes line,
  price · volume, flag, hover image, `AddToBagButton`. `ProductCardData` has
  notes, subtitle, collection name/kind, volume — **no scent profiles**.
- `ProductForm` (892 lines) — sections for identity, type, pyramid, commerce,
  images.
- `CraftStep` (6 rows, /craftsmanship) — not reused: its "Ingredient sourcing —
  four continents" says something different from the oils story.

## 4. Decisions (owner approves or edits before execution)

1. **Scope:** `/perfume/[slug]` only. `/ritual/[slug]` (mists) and `/set/[slug]`
   keep their pages. Collection pages (the rest of the mockup) are **Phase 3**.
2. **Materials = three rows per perfume, one per stage.** Picked from the
   existing Ingredients library (photo, Latin name and origin come from there),
   plus a one-line "touch" per product, EN + AR. A missing material is added in
   Admin → Ingredients first. Fewer than three → the section shows what exists;
   none → the section and its chapter disappear.
3. **Film per perfume:** one Cloudinary video URL on the product, ≤ 20 s, no
   sound, validated with the existing helpers. No film → no film chapter.
4. **Bottle cut-out per perfume:** one transparent PNG/WebP uploaded in admin,
   used only by the bottom bar. None → the bar shows name, size · price and the
   button, no bottle.
5. **Reviews** reuse `product_comment` and `RatingSummary` unchanged; they move
   between the ritual and the oils section. No review → "Be the first to
   review".
6. **Wear · Layer · Carry** is derived, not authored: the Eau de Parfum plus the
   Body Mist and Hair Mist whose `name` matches (case-insensitive). Missing
   members are left out; if only the perfume exists the section is hidden. The
   "Add the ritual" button adds each item through the existing cart action —
   no new pricing, no bundle discount.
7. **Natural oils section** — one editable block for the whole site: eyebrow,
   title, body, three pillars, four steps (title, body, photograph), EN + AR.
   Copy states "natural, certified oils from a perfumery-oil house in Grasse,
   France". **The supplier is never named** (owner, 2026-12-03).
8. **Buy panel shows the perfume only** — no format switcher (owner). Size and
   price on one line, one button, four reassurance lines, notes / how to wear /
   delivery as rows.
9. **Bottom bar** replaces `StickyPurchaseBar`'s look: shows whenever the main
   Add to bag is out of view; bottle cut-out standing half above the bar's top
   edge; name, then "100 ml · EGP 1,470" (no type); one button. Same `inert`
   handling.
10. **Product card v2** everywhere `ProductCard` is used: kicker (collection or
    type) → name → up to two scent families with colour dots → epigraph **only
    in Noir** → price · size, price lines aligned across a row. Frosted round
    *turn* button on the photo; the back shows epigraph, notes, all families,
    "Natural oils · Grasse". Desktop: small frosted "Add +" pill on hover;
    phone: round "+". Products without notes still turn (epigraph + one line).
11. **Family colours** are fixed tokens per scent-profile slug (oriental, floral,
    fresh, woody, gourmand), added to `globals.css`; an unknown profile uses gold.
12. **Chapter bar** (sticky under the header): The story · The materials ·
    The film · The ritual · Reviews · The oils — only chapters that exist.

## 5. Schema (migration `0085_product_story_media.sql`)

- `"Product"."filmUrl" text null`, `"Product"."bottleCutoutUrl" text null`,
  `"Product"."bottleCutoutAlt" text null`, `"bottleCutoutAlt_ar" text null`.
- `"ProductMaterial"`: `id text pk`, `productSlug text not null references
  "Product"(slug) on update cascade on delete cascade`, `ingredientId text not
  null references "Ingredient"(id) on delete restrict`, `tier text not null
  check (tier in ('TOP','HEART','BASE'))`, `line text`, `line_ar text`,
  `unique (productSlug, tier)`. RLS: public select; writes service role only.
- `"OilsStory"` (one row, id `'house'`): `eyebrow, title, body` + `_ar`,
  `pillars jsonb` (three `{title, title_ar, text, text_ar}`).
  `"OilsStep"`: `id, sortOrder, title, body, imageUrl, imageAlt` + `_ar`.
  RLS public select. Seeded with the mockup's wording (Appendix A).
- Additive only; `npm run db:migrate` reloads PostgREST. Applied **before** the
  code deploys (old code ignores new columns/tables).

## 6. Files likely to change

```
supabase/sql/0085_product_story_media.sql                 (new)
src/types/catalog.ts, src/schemas/db/catalog.ts            (film, cut-out, materials, card profiles)
src/services/products.ts                                   (materials, ritual trio, card profiles)
src/services/oils-story.ts                                 (new)
src/app/[locale]/perfume/[slug]/page.tsx                   (new order)
src/components/ecommerce/ProductGallery.tsx                (2×2 on desktop)
src/components/ecommerce/ProductPurchase.tsx               (reassurance lines)
src/components/ecommerce/StickyPurchaseBar.tsx             (bottle, new rule)
src/components/ecommerce/ProductCard.tsx                   (v2)
src/components/product/ChapterBar.tsx                      (new, client)
src/components/product/ProductMaterials.tsx                (new, client island for the scroll frame)
src/components/product/ProductFilm.tsx                     (new, client: play/pause)
src/components/product/ProductRitual.tsx                   (new)
src/components/product/OilsJourney.tsx                     (new)
src/components/admin/ProductForm.tsx                       (Story & media section)
src/app/[locale]/admin/content/oils/page.tsx + form        (new)
src/actions/admin/products.ts, src/actions/admin/oils.ts   (new action)
src/lib/admin/revalidate.ts                                (oils → every perfume page)
src/lib/i18n/dictionaries/en.ts, ar.ts
src/app/globals.css                                        (family tokens, frosted control)
```

## 7. Implementation requirements

- Server Components by default; client islands only for: chapter bar
  (IntersectionObserver), materials frame swap, film control, card turn, bottom
  bar. No new dependencies.
- **Performance:** LCP stays the first gallery photograph (priority). Film:
  `preload="none"`, poster from `firstFramePoster`, plays when in view, paused
  for `prefers-reduced-motion`. Material photos lazy, `sizes` set. Card v2
  adds no client JS per card beyond the turn button (one shared listener).
  Lighthouse on `/perfume/onyx-night`: Performance ≥ 95 mobile, no CLS.
- **Motion:** opacity/translate reveals with the house ease, no spring.
- **Accessibility:** turn button has `aria-pressed` and a label; the back is
  `aria-hidden` until turned; film has a labelled play/pause button and no
  autoplay with sound; chapter bar is a `nav` with `aria-current`.
- **RTL:** every new block mirrors in Arabic; the bottle sits on the start edge.
- Every admin action: `requireAdmin()` first, Zod, try/catch, typed result;
  product save revalidates the product (existing); oils save revalidates every
  perfume page (`revalidatePath("/[locale]/perfume/[slug]", "page")`).
- Zero `any`. Empty, loading and error states for every new section.

## 8. Security requirements

- Film URL: Cloudinary video only (`isCloudinaryVideo`), duration capped by the
  transformation, audio stripped (`withoutAudio`).
- Cut-out upload through the existing signed Cloudinary upload; PNG/WebP only.
- New tables: RLS on, anon `select` only.
- Supplier name absent from code, comments, copy and commits.

## 9. Acceptance criteria

- `/perfume/onyx-night` renders in the mockup's order, EN + AR, desktop + phone.
- Removing the film / materials / cut-out in admin hides exactly their part.
- Wear · Layer · Carry shows Onyx Night EDP + Body Mist + Hair Mist with the
  live prices; "Add the ritual" puts three lines in the bag.
- Bottom bar appears when the main button leaves view, hides when it returns.
- Cards on Signature, Noir, Gemstone, Body Care, search and related rails match
  card v2; prices align across rows; Noir shows its epigraph.
- Admin: materials, film, cut-out editable per perfume; Content → Natural oils
  editable; saves reflect on the storefront without a deploy.

## 10. Checks

`npx tsc --noEmit` · `npm run lint` · `npx tsx --test scripts/*.test.ts` (new
tests: ritual trio derivation, material ordering, film URL validation) ·
`npm run build` · `npm run db:verify` · Lighthouse on one perfume page.

## 11. Manual test steps

1. Admin → Products → Onyx Night → Story & media: pick Frankincense (top), Oud
   (heart), Ambergris (base), write a line each, paste the film URL, upload the
   cut-out, save.
2. Open `/perfume/onyx-night`: four photographs; buy panel; scroll — chapter bar
   follows, materials frame changes per stage, film plays, pause works.
3. Scroll past the buy button → bottom bar rises with the bottle; scroll back →
   it hides.
4. "Add the ritual" → bag has three items at their own prices.
5. Switch to Arabic → everything mirrors, Arabic copy shows.
6. Admin → Content → Natural oils → edit a step title → the perfume page shows it.
7. Open Signature and Noir grids → card v2; turn a card; hover "Add +".

## 12. Staging (one local commit each, self-tested, no push until OK)

- **0** — header logo: the "KHEM" wordmark alone (owner agreed 2026-12-04).
  Live text in the heading face, ground colour, header and checkout header;
  the falcon stays in the footer, loader and icon.

- **A** — migration 0085 + types + services + admin (Story & media, Natural oils).
- **B** — the perfume page (order, materials, film, ritual, reviews move, oils,
  bottom bar).
- **C** — product card v2 across all grids.

## Appendix A — seed wording for the Natural oils block

- Eyebrow: What is inside the bottle / ما في داخل القارورة
- Title: Natural oils, from Grasse. / زيوت طبيعية من غراس.
- Body: Every KHEM creation is built on natural, certified oils from a
  perfumery-oil house in Grasse, France. The journey from flower to flacon is
  short, and every step can be named. / كل إبداع من كِيم مبنيّ على زيوت طبيعية
  معتمدة من دار زيوت عطرية في غراس بفرنسا. الرحلة من الزهرة إلى القارورة قصيرة،
  ويمكن تسمية كل خطوة فيها.
- Pillars: Natural — Botanical oils / طبيعي — زيوت نباتية · Certified —
  Certified sources / معتمد — مصادر معتمدة · Grasse — Distilled in France /
  غراس — مقطّرة في فرنسا
- Steps: I The botanicals · II Distilled in Grasse · III Composed by KHEM ·
  IV Finished by hand (wording as in the mockup; Arabic drafted at build time for
  owner review).

## Progress (updated 2026-12-05) — read this first in a new chat

Branch `feat/pdp-materials-story` (stacked on `chore/retire-home-kind`).

| Stage | State | Commit |
|---|---|---|
| 0 — header wordmark "KHEM" | done | 4f0ffd4 |
| (fix) 0085 hair mists readable in scent families | applied to prod | a1bc390 |
| A — 0086 schema (applied), Story & media editor, Content → Natural oils | done | c220769, ffd4f59 |
| B — the perfume page as a story of its materials | done | 35b5dfd |
| (owner) stay-on-page + bottom falcon loader, whole site; space under reviews | done | 1b145fa |
| (owner) oils seal: falcon instead of "K" | done | see git log |
| C — product card v2 across all grids | done (local, not pushed) | see git log |

### Stage C outcome (2026-12-05)

- Families: `PRODUCT_CARD_COLUMNS` embeds `profiles:ScentProfileProduct(profileSlug)`
  (same select, no N+1); `ProductCardData.scentProfiles` is in canonical order
  (`orderScentProfiles()`), the order the perfume page's chips use.
- Card: `src/components/ecommerce/ProductCard.tsx` (still a Server Component).
  Rules in `src/lib/product-card.ts` (`cardKicker`, `showsEpigraphOnFront` —
  slug `noir`), tested in `scripts/product-card.test.ts`.
- Turn: plain server button `data-card-turn`; one delegated listener
  `CardTurnController` in the `[locale]` layout toggles `data-turned`,
  `aria-pressed`, the back's `aria-hidden`/`inert`, and the add control's
  `inert`. Escape turns back. CSS `.turn-flip` in `globals.css` (perspective in
  the transform so the controls stay above the stretched link); reduced motion
  fades instead of rotating.
- Add: `AddToBagButton variant="frosted"` — round "+" on touch, "Add +" pill on
  `can-hover` devices from `md`, rising on hover/focus. Sold out: no control.
- Body Care now renders card v2; `MerchGrid`/`MerchCard` (format filter never
  enabled) and `merchFilter` strings removed. Discovery/Gift keep
  `DiscoverySetCard`; the Gallery home keeps its own cards.
- `ProductFlag` sides are now physical by locale (an LTR badge island used to
  drift left in Arabic, under the turn button).
- Back without notes shows the description (3–4 lines); phone back uses
  compact dotted families so four families fit a half-width card.
- Owner adjustments (2026-12-05): the back's first line is the kicker alone
  (collection name, or Body Mist / Hair Mist). A mist with no notes of its own
  borrows its namesake perfume's pyramid (`cardPyramid()` +
  request-cached `getPerfumePyramids()`); a mist's own notes always win, so
  entering notes on a mist in admin overrides the borrowed ones. With more than
  three families, "Natural oils · Grasse" hides on phones so nothing clips.

Data already saved on production: Onyx Night materials — TOP frankincense,
HEART oud, BASE ambergris (owner: "amber" is the Ambergris ingredient), with
EN + AR lines. Film and bottle cut-out are empty (owner adds them in admin).

### Stage C brief (decision 10 + owner refinements, 2026-12-03/04)

Card v2 everywhere `ProductCard` renders (collection grids, search, related,
home rails). Under the photograph, in order: **kicker** (collection name, or
the type for mists/sets) → **name** (own line, never shares the row with the
price) → **up to two scent families with colour dots** (one line, nowrap) →
**the product's own line (subtitle) only in the Noir collection** → **price ·
size** pinned to the bottom so prices align across a row. Front: frosted
round **turn** button top-right on the photo (every card turns); desktop: a
small frosted **"Add +"** pill that rises on hover, phone: a round frosted
"+". Back (obsidian): the subtitle, the notes pyramid (or one line for
products without notes), all families, "Natural oils · Grasse". The flag
stays top-left. Families need `ProductCardData` to carry scent profiles —
add them to the card query without slowing grids (one joined select, no N+1).
Family colour tokens per slug in `globals.css` (oriental, floral, fresh,
woody, gourmand; unknown → gold). Mockup: tab "Product card", version 7 of
https://claude.ai/artifact/XLqKWE6zEtfefSzfrV1Pqi (the mockup source is in a
past session's scratchpad; rebuild from this brief if it is gone).

Rules that still apply: never touch pricing / checkout / auth / data logic
unasked; production DB writes only with the owner's OK; commit locally, push
only on OK; never name the oils supplier.
