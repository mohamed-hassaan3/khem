# Quick Access pages redesign — New Arrival, Best Sellers, Discovery Sets, Gift Sets (+ three fixes)

Branch `feat/quick-access-redesign` (from `main` 29365cc), built in the worktree
`../khem.worktrees/quick-access` so the uncommitted SEO/llms work on
`feat/paymob` is untouched. Mockup approved by the owner on 2026-12-08:
https://claude.ai/artifact/12hAjA4knNSjHAaPbLBrLY ("great, execute").

## Goal

Rebuild the four Quick Access pages in the language of the collection editions
and the PDP — cinematic, editorial, mobile first — with New Arrival as the
"launch moment" of the storefront. Fix three defects the owner reported.

## Owner decisions (2026-12-08)

- **New Arrival stays the Noir release as it is**: membership is still the
  `NEW_ARRIVAL` tag (today: Kyphi and Mendesian, both Noir). No data change.
- Banner imagery may come from Unsplash where the page has no stored image; a
  document of AI-generation prompts per page is delivered for replacing them.
- "Do what you see as staff engineer" — the mockup's placeholders resolve to
  stored data only (see Assumptions).

## Skills / docs read

AGENTS.md; `node_modules/next/dist/docs/` patterns already in use (ISR,
`generateStaticParams`, Server Components). No Clerk / Supabase schema / AI SDK
work, so those skills do not apply.

## Existing code inspected

`app/[locale]/new-arrival/page.tsx`, `ArrivalShowcase`, `NewArrivalHero`,
`collections/[slug]/page.tsx` (`renderMerchPage`, `CategoryView` for
DISCOVERY/GIFT), `CategoryView`, `CollectionView`, `CategoryHero`,
`DiscoverySetCard`, `DiscoveryComparison`, `FeatureTriptych`, `ProductCard`,
`CardTurnController`, `.turn-*` CSS, `StickyPurchaseBar`, `ProductPurchase`,
`services/products.ts` (`getNewArrivals`, `getBestSellerSlugs` — ranked by
units sold over the window, admin flag fills), `services/product-story.ts`
(`bottleCutout`, `filmUrl`), `services/comments.ts`
(`getProductRatingSummary`), editions components (`EditionOpener`,
`NotesTicker`, `DiscoverySplit`, `ServicesStrip`, `tone.ts`), `NewsletterForm`.

## Assumptions (no invented data)

- No "release number" column exists → the hero eyebrow is the dictionary's
  "Just Unveiled" + the headliner's collection name, never "Release 07".
- Kyphi and Mendesian have no bottle cut-out → every bottle stage accepts the
  cut-out when present, else the primary photograph inside an arched frame.
- Best Sellers order = `getBestSellerSlugs()` order (units sold, then the admin
  flag). Ranks are shown as roman numerals; no figures are printed.
- Ratings = published reviews only (`getProductRatingSummary`); a product with
  no reviews shows no stars. No review quotes are fabricated — the review band
  is not built (it would need a new query and moderation rules; follow-up).
- Discovery "credit" copy renders only when `discoveryCreditEnabled`.
- Gift price bands are not built: three sets do not need a filter. Follow-up
  when the range grows.
- Stored banners (`MerchPage`, category/collection `bannerUrl`) stay the hero
  photograph wherever the admin set one; Unsplash only fills what has no field.

## Files likely to change

- `src/app/globals.css` — card-turn fix; new `.qa-*` utilities (halo, stage).
- `src/components/ecommerce/StickyPurchaseBar.tsx` — bottle half in/half out.
- `src/components/ecommerce/DiscoverySetCard.tsx` — collapsed includes.
- `src/components/ecommerce/SetIncludes.tsx` (new, client) — the 3 + "N more".
- `src/app/[locale]/new-arrival/page.tsx` — new composition.
- `src/components/arrival/*` (new) — `ArrivalHero`, `ArrivalLineup`,
  `ArrivalChapter`, `BottleStage`, `ArrivalStickyBar`.
- `src/components/ecommerce/BestSellersView.tsx` (new) + `collections/[slug]`
  `renderMerchPage` swaps `CollectionView` for it.
- `src/components/ecommerce/CategoryView.tsx` — DISCOVERY and GIFT branches.
- `src/components/sets/*` (new) — `SetsHero`, `PromiseThread`, `SetFeature`,
  `GiftRitual`, `SetsClosing`.
- `src/lib/i18n/dictionaries/{en,ar}.ts` — new keys, both languages.
- `src/docs/quick-access-banner-prompts.md` (new) — AI banner prompts.

## Implementation requirements

1. **Fix A — sticky bar.** Remove the width cap that shrinks the cut-out.
   Bottle height ≈ 1.7× bar height, positioned so half sits above the bar's top
   edge; contact shadow ellipse on the bar under its base + directional
   drop-shadow. Name/price padding clears the bottle. Same fade/slide.
2. **Fix B — card turn.** `backface-visibility: hidden` on `.turn-face` *and its
   descendants*; front face `translateZ(1px)`; front `visibility: hidden` at the
   90° mark when turned; sold-out dimming moves off the face onto the image.
3. **Fix C — set card.** First 3 includes, then a real `<button>` "+ N more"
   (`aria-expanded`, above the stretched link) that expands in place; "Show
   less" collapses. ≤3 entries: no button.
4. **New Arrival.** Obsidian hero (Unsplash smoke on black), headliner = first
   arrival: outlined collection name behind a bottle stage with gold halo,
   name, subtitle, price, Add to Bag + Discover. Notes ticker of all arrivals'
   notes. Lineup of numbered tiles (2-up at 2 arrivals, 3/4 up as it grows,
   scroll-snap row on phones). One chapter per arrival alternating ivory/dark:
   numeral, bottle stage, story, pyramid rows, price, Add + Discover. Campaign
   band only if the headliner has a film (`filmUrl`), else an Unsplash still.
   Release discovery set band via `DiscoverySplit` only when a discovery set
   names the arrivals and the credit is on. Newsletter band ("Be the first to
   know"), closing link to the catalogue. Mobile sticky headliner bar after
   the hero (same bottle treatment as Fix A). Empty state kept.
5. **Best Sellers.** Ivory page; hero = stored MerchPage banner + title;
   podium of the first three (centre tallest, dark riser) with rank numeral,
   stars when reviewed, price, add-to-bag; a "complete list" grid of
   `ProductCard` from rank 4 on (hidden when ≤3), with a discovery-set insert;
   cross-links to Gift Sets and New Arrival; `ServicesStrip`.
6. **Discovery Sets.** Obsidian hero over the stored banner, centred title,
   credit note; promise on a gold thread (2 steps when credit is off); the set
   grid with the new card (vial count badge = includes.length); comparison
   table kept; Unsplash temple-corridor closing band linking to Gift Sets.
7. **Gift Sets.** Obsidian split hero (stored banner in a framed panel + note);
   featured first set as a wide split, remaining sets in a 2/3-up grid; ritual
   of presentation (three numbered panels); closing band offering discovery
   sets as a gift; `ServicesStrip`.
8. Motion: `Reveal` (existing, ease 0.16,1,0.3,1, no spring); reduced motion
   respected by existing utilities. No new dependencies.
9. Arabic: every new string in `ar.ts`; RTL via logical properties
   (`start`/`end`, `ps`/`pe`); product names stay LTR islands.

## Security

No new actions, routes, env vars or queries beyond existing services. Rating
summary uses the existing admin-read service already used by the PDP. No
`dangerouslySetInnerHTML`. Unsplash host is already allow-listed.

## Acceptance criteria

- The four pages render with real data in EN and AR, 390px → 1440px, no
  horizontal scroll, no layout shift from the bottle stages.
- Kyphi/Mendesian (no cut-out) and Onyx Night/Amber (cut-out) both look right.
- The sticky bar bottle is visibly half above the bar on Onyx Night's PDP.
- Turning a card while hovering never shows the bottle over the back.
- The Complete Library card shows 3 entries + "+ 9 more"; expanding works and
  does not stretch its neighbours.
- `npx tsc --noEmit` and `npm run lint` pass.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm run build` (where the env allows),
then a browser pass on a dev server in the worktree (port 3100).

## Manual test steps (owner)

1. `/new-arrival` and `/ar/new-arrival` — hero, ticker, lineup, two chapters,
   newsletter; scroll on a phone and see the sticky bar appear after the hero.
2. `/collections/best-sellers` — podium order matches best sellers; stars only
   on reviewed products.
3. `/collections/discovery` — "The Complete Library" shows 3 + "+ 9 more".
4. `/collections/gift-set` — featured set, grid, ritual.
5. `/perfume/onyx-night` — scroll past the buy block; the bottle stands half
   out of the bar with a shadow.
6. Any collection page — hover a card and tap its turn button; the back
   appears cleanly.

## Progress / outcome (2026-12-09)

Built in five local commits on `feat/quick-access-redesign`. Not pushed.

| Commit | What |
| --- | --- |
| `0acb9e6` | Fixes A–C + the `quickAccess` dictionary block (EN + AR) |
| `fae830f` | New Arrival — the unveiling |
| `b794aa6` | Best Sellers — podium in rank order |
| `f7f3baf` | Discovery + Gift Sets |
| (this) | Revalidation gaps, banner prompts doc, this outcome |

**Root causes found while building**

- **Fix A (sticky bar).** The bottle cut-out PNG is mostly transparent canvas
  (Onyx Night: 922×1152 file, glass 302×738), and the bar also capped the width
  at 56px. The visible bottle was ~18×45px. `trimmedCutoutUrl()` adds
  Cloudinary's `e_trim`, so the image is the glass and the CSS height is the
  bottle's real height.
- **Fix B (card turn).** `.img-zoom` gives the photograph its own transform
  transition, so Chrome/Safari composite it on its own layer, and
  `backface-visibility` is not inherited. Verified in the browser: hovered, then
  turned, captured at 450ms. The back is clean.
- **Best Sellers ranking** already existed: `getBestSellerSlugs()` ranks by units
  sold, then the admin flag. Today that is Kyphi, Silk Serenity, Mendesian, then
  five more.

**Decisions made on the way**

- New Arrival hero leads with the first `NEW_ARRIVAL` row (Kyphi). Neither Kyphi
  nor Mendesian has a cut-out, so `BottleStage` shows their photograph in an
  arched frame. Adding cut-outs in the admin (story section) upgrades them to
  free-standing bottles automatically.
- The release set is matched on contents: The Noir Initiation (KYPHI, MENDESIAN).
- Discovery credit is currently **off** in Benefits, so the credit line and the
  third promise step are hidden, as the old page did.
- The review-quote band from the mockup was not built: it needs a moderation
  rule for which reviews are quotable. Follow-up if wanted.
- Gift price-band filters were not built (three sets).
- Retired with no importers left: `NewArrivalHero`, `ArrivalShowcase`,
  `CategoryHero`, `FeatureTriptych`, `DiscoverySetCard`.
- Freshness: a discovery-set write now refreshes `/new-arrival`, and a new
  review refreshes `/collections/best-sellers` (`revalidate.ts`, `comments.ts`).
- The stored Gift Sets banner (pastel boxes on pale blue) is the one image
  that clashes with the new dark page. A replacement prompt is in
  `src/docs/quick-access-banner-prompts.md` §5.

**Checks:** `npx tsc --noEmit` clean, `npm run lint` clean, `npm run build`
passes. Browser pass on :3100: all four pages at 1440 and 390, `/ar/new-arrival`
RTL, includes toggle (3 → 12 → 3, no navigation), sticky bar on
`/perfume/onyx-night` desktop + phone, card turn mid-frame.

**Dev-only noise, not from this work:** the "1 Issue" badge is the CSP `eval`
notice. Occasional Cloudinary `upstream image response timed out` in the dev
optimizer when many images load at once. `next dev` regenerates `AGENTS.md`
(`agentRules`); it was restored and is never committed.

## Final audit (2026-12-09, before push)

Diff review of `main..HEAD` found and fixed:

- Best Sellers' empty state printed Discovery's copy → its own `quickAccess.bestSellers.empty` (EN + AR).
- `PromiseThread` put the decorative thread `<span>` inside an `<ol>` (invalid list content) → moved beside the list.
- `m-0` + `mx-auto` on the same element (podium, promise) → explicit `my-0`, no order-dependent margins.
- `SetIncludes` keyed rows on their free text → index-qualified keys (an admin can list the same line twice).
- A one-arrival lineup carried two max-widths → one, chosen by release size.
- Gift hero on phones: bright stored banner washed out the title → stronger mobile scrim.

Automated sweep, 4 pages × EN/AR × 1440/390 (16 runs): no horizontal overflow, exactly one `<h1>`, no broken images, no non-`<li>` list children, every image has `alt`, no console errors beyond the dev-only CSP `eval` notice.

Production build (`npm run build`) passes; `next start` smoke test: the four pages, the two set collections, `/perfume/onyx-night` and `/collections/noir` in both locales all 200 from the prerender. `tsc` and `npm run lint` clean.
