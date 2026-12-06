# Phase 3 — the collection pages as editions ("KHEM Collection Journeys")

> Status: **draft for owner approval** (2026-12-05).
> Follows Phase 2 (`prompts/pdp-materials-story.md`, Stages 0/A/B/C pushed at
> ad5acdc on `feat/pdp-materials-story`).
> Visual reference: mockup "KHEM Collection Journeys",
> https://claude.ai/artifact/XLqKWE6zEtfefSzfrV1Pqi — tabs **Collections,
> Fragrances, Signature, Noir, Gemstone, Scent profiles, Body Care, Body Mist,
> Hair Mist** (approved in conversation 2026-12-03/04). Mockup source survives
> at `/private/tmp/claude-501/-Users-mh3-web-development-projects-khem/d0f04002-e9ec-402b-9aa8-e58adeb762ea/scratchpad/mock3/khem-collection-journeys.html`.

## 1. Goal

Turn every `/collections/…` page from "hero + grid" into an **edition**: a page
a visitor travels through, with the grid early for the visitor who came to buy,
then the materials, the ritual (wear · layer · carry), the natural oils and the
house services. Each collection gets its own character — Signature light,
Noir dark, Gemstone in colour, Body Care as two rituals — built from **one set
of shared bands**, so ten pages do not become ten codebases.

Nothing about price, stock, checkout, auth, cart or order logic changes.
**No schema change.** Every new band reads data that already exists.

## 2. Skills read

- `AGENTS.md` (§2–3 design, §8 revalidation, §10 auth, §12 checklist)
- `node_modules/next/dist/docs/` — Server/Client boundaries, `next/image`, ISR
- (No Supabase migration; `supabase` skill not needed. No AI SDK.)

## 3. Existing code and data inspected

- `src/app/[locale]/collections/page.tsx` → `<CollectionView collection={null}>`
  (overview: chips `?facet=`, sort, all products).
- `src/app/[locale]/collections/[slug]/page.tsx` (458 lines) dispatches:
  category (`fragrances` → `CollectionView`; `body-care`/`discovery`/`gift-set`
  → `CategoryView`) → collection (FRAGRANCE → `CollectionView`, else
  `CategoryView`) → merch page (best sellers, new) → scent profile.
- `CollectionView` (303) — hero, tab bar of categories, `CollectionGrid`
  (client: chips + sort over server-rendered cards). Noir already dark.
- `CategoryView` (276) — BODY: hero + triptych + card grid (Stage C);
  DISCOVERY / GIFT: `DiscoverySetCard`, comparison table.
- Stage B pieces to reuse: `ProductRitual` (client; wear · layer · carry with
  "add the ritual"), `OilsJourney` + `getOilsStory()` (house-wide oils block,
  editable in Admin → Content → Natural oils), `getRitualCompanions()` (name
  rule, decision 6), card v2 (`ProductCard`, `cardPyramid`).
- Data (production, read-only check 2026-12-05): 7 collections — signature (6),
  noir (2), gemstone (6), body-mist (4), hair-mist (4), discovery-sets (3),
  gift-sets (3); categories fragrances, body-care, discovery, gift-set.
  `Ingredient` (9 rows, photo + Latin name + origin, EN+AR) linked to products
  by `IngredientUsage.productSlug`. Every perfume has a 3×3 pyramid (EN+AR).
  Hair Mist banner is still a room-spray photograph (owner replaces).
- Revalidation: `revalidateIngredients()` re-renders profile pages but **not**
  collection pages; collection/product saves already re-render `/collections`
  and the collection/category paths.

## 4. Decisions (owner approves or edits before execution)

1. **Shared bands, one file each** (`src/components/collections/`):
   - `EditionOpener` — full-bleed banner (existing `bannerUrl`), title,
     eyebrow ("Chapter II · Two extraits for the night"), lede (collection
     description), three meta figures derived from the products (count,
     flacon size, price "from"). Light or dark variant.
   - `NotesTicker` — slow marquee of the collection's most frequent notes
     (derived from the pyramids, top 12). Paused under reduced motion,
     `aria-hidden` (decorative; the notes are on the cards).
   - `Manifesto` — one centred line in the heading face (dictionary copy).
   - `IngredientPoster` — a portrait tile cut from an `Ingredient` photo with
     its name, Latin name and kicker, linking to `/ingredients#slug`; stands
     **inside** the grid like a plate in a book (grid positions fixed per
     page: e.g. after card 2 and card 5). Posters = ingredients used by the
     collection's products (`IngredientUsage`); none → no poster, grid closes.
   - `PosterWall` — the same posters as a horizontal snap rail.
   - `Spotlight` — one product across the screen: two photographs (hover
     swaps), name, line, notes, price, "Discover" → product page, add to bag.
     Product = the collection's best seller, else the first in sort order.
   - `ServicesStrip` — the four house services (delivery threshold,
     packaging, 7-day returns, Discovery Credit when enabled), reusing the
     existing benefit settings and trust copy; dark variant for Noir.
   - Reused: card v2 grid, `ProductRitual` (for collections: one row per
     accord — the Eau de Parfum + Body Mist + Hair Mist sharing a name; up to
     four accords as tabs on the collection pages), `OilsJourney`.
2. **Per-page sequence** (mockup `seq`, trimmed to what the data supports):
   - **Signature** (light): Opener → Ticker → Manifesto → Grid + 2 posters →
     Spotlight (best seller) → Poster wall → Ritual (accord tabs) → Oils →
     Discovery split (existing Discovery Credit copy; hidden when the credit
     is off) → Services.
   - **Noir** (dark throughout): Opener → Ticker → Spotlight #1 → Poster wall
     (night materials) → Spotlight #2 (reversed) → Manifesto → the Noir sets
     (gift/discovery products whose name or `includes` mention Noir — derived;
     none → band hidden) → Services (dark).
   - **Gemstone**: Opener → Stone selector (chips; lights one card, dims the
     rest; client island, no URL change) → Grid + 3 colour posters (typographic
     tiles in each stone's hue — **fixed per-slug colour tokens in
     `globals.css`**, like the family colours; unknown stone → gold) →
     Spotlight → Services.
   - **Fragrances** (category): Opener → Family finder (five round family
     portraits → `/collections/<family>`) → three acts (each collection's
     banner band → its grid with one poster; Noir act dark) → Oils → Services.
   - **Scent profiles** (×5): Opener (profile banner) → Family switcher
     (same five portraits, current one marked) → Ticker (the family's most
     frequent notes) → **Wear it / Layer it / Carry it** groups (perfumes /
     body mists / hair mists in that family; empty group disappears) →
     Material posters → Services.
   - **Body Care** (category): Opener → **Two doors** (Body Mist / Hair Mist,
     each the collection banner, linking to the collection page) → filter
     chips (All · Body Mist · Hair Mist; client, no URL change) + grid →
     Ritual (accord tabs) → Oils → Services. Replaces today's triptych.
   - **Body Mist**: Opener (light) → Ticker → Grid + 1 poster → Ritual →
     **Three gestures** (dark band: dictionary copy) → Oils → Services.
   - **Hair Mist**: Opener (dark) → Ticker → Three gestures (timeline) →
     **Accord rows ×4** (alternating photo / text: Hair Mist name, its
     namesake perfume's line, "the same accord in other forms" links to the
     EDP and Body Mist with live prices, add to bag) → Oils → Services.
   - **Overview** `/collections`: Opener → **Chapter rail** (one link per
     collection) → existing chips + sort + grid stay (the buying tool) →
     **Chapter bands** (each collection: banner one side, its first four
     cards the other, alternating sides and grounds, "Enter the chapter") →
     Ritual (accord tabs) → Oils → Family finder → Services.
     *Mockup's tabbed best-seller carousel and journal split are left out*:
     the chips already cut best sellers, and the journal has its own page.
   - **Discovery / Gift sets / merch pages (best sellers, new)**: unchanged
     except Opener + Services, for one visual family.
3. **Copy**: new lines (eyebrows, manifestos, three gestures, chapter rail
   labels, services) go in `en.ts` + `ar.ts` dictionaries, Arabic drafted for
   owner review. Not admin-editable in this phase — a later "Content →
   Collections" editor can lift them into a table without changing the bands.
   **The oils supplier is never named.**
4. **No schema, no new tables, no data writes.** All derivations are pure
   functions in `src/lib/collections/` with tests.
5. **Freshness**: an ingredient save must also re-render every collection page
   (posters) → add the collection and category paths to
   `revalidateIngredients()`. Product saves already cover the rest.

## 5. Schema

None.

## 6. Files likely to change

```
src/components/collections/EditionOpener.tsx        (new, server)
src/components/collections/NotesTicker.tsx          (new, server; CSS marquee)
src/components/collections/Manifesto.tsx            (new, server)
src/components/collections/IngredientPoster.tsx     (new, server)
src/components/collections/PosterWall.tsx           (new, server)
src/components/collections/Spotlight.tsx            (new, server + AddToBagButton)
src/components/collections/ServicesStrip.tsx        (new, server)
src/components/collections/FamilyFinder.tsx         (new, server)
src/components/collections/StoneSelector.tsx        (new, client island)
src/components/collections/AccordRitual.tsx         (new, client: tabs over ProductRitual rows)
src/components/collections/AccordRow.tsx            (new, server — Hair Mist)
src/components/collections/ChapterBand.tsx          (new, server — overview, Fragrances)
src/components/collections/TwoDoors.tsx             (new, server — Body Care)
src/lib/collections/derive.ts                       (new: ticker notes, posters, spotlight, accords, meta, Noir sets)
scripts/collection-derive.test.ts                   (new)
src/services/collections.ts                         (new: one loader per page, request-cached, parallel queries)
src/components/ecommerce/CollectionView.tsx         (compose bands per slug)
src/components/ecommerce/CategoryView.tsx           (Body Care / Body Mist / Hair Mist editions)
src/app/[locale]/collections/page.tsx, [slug]/page.tsx   (pass the extra data)
src/lib/admin/revalidate.ts                         (ingredient → collection paths)
src/lib/i18n/dictionaries/en.ts, ar.ts
src/app/globals.css                                 (stone hue tokens, ticker keyframes)
```

## 7. Implementation requirements

- **Server Components by default.** Client islands only: stone selector,
  Body Care filter chips, accord tabs (+ existing `ProductRitual`,
  `CollectionGrid`, `AddToBagButton`, card turn listener). No new dependency.
- **Data**: one loader per page in `src/services/collections.ts`, every query
  in parallel (`Promise.all`), request-memoised (`cache`). Extra queries per
  page at most: ingredients (1), ritual companions for the page's accords (1
  `in()` query, not one per accord), oils story (cached, existing). Card
  queries unchanged.
- **Performance**: LCP stays the opener photograph (`priority`, correct
  `sizes`); everything below the fold lazy. Ticker is CSS-only. No CLS (fixed
  aspect ratios). Lighthouse mobile ≥ 95 on `/collections/signature` and
  `/collections/body-care`.
- **Motion**: house ease, opacity/translate reveals (existing `<Reveal>`),
  no spring, ticker paused for `prefers-reduced-motion`.
- **Accessibility**: one `h1` per page; bands are `section`s with headings;
  ticker `aria-hidden`; selector/chips are `button`s with `aria-pressed`;
  posters are links with names; dimmed cards stay reachable.
- **RTL**: every band mirrors; alternating bands swap with direction;
  product names stay LTR islands.
- **Empty states**: every derived band hides when it has nothing (no
  posters, no companions, one product, no Noir sets, credit off). A page
  with zero products shows the opener, the existing empty line and services.
- Existing behaviour kept: `?facet=` chips and sort on the overview, category
  tab bar, `NavGround`, metadata, `generateStaticParams`, ISR windows,
  prelaunch redirects.
- Zero `any`; Zod at every row boundary; try/catch → `logFailure` and an empty
  band, never a thrown page.

## 8. Security requirements

- Read-only public queries through `getSupabasePublic()` (RLS applies); no
  service role, no new Server Action, no admin change.
- Supplier name absent from code, comments, copy and commits.

## 9. Acceptance criteria

- Signature, Noir, Gemstone, Fragrances, the five profiles, Body Care, Body
  Mist, Hair Mist and `/collections` render their sequence (decision 2), EN +
  AR, phone + desktop, with no band that has nothing in it.
- Posters show only ingredients used by that page's products; the stone
  selector dims all but the chosen stone; Body Care chips filter in place.
- Ritual tabs show each accord's EDP + Body Mist + Hair Mist at live prices;
  "Add the ritual" adds each in-stock item once.
- Editing an ingredient, a product, a collection banner or the oils block in
  admin shows on the collection pages without a deploy.
- Overview chips/sort, Discovery/Gift pages and card v2 behave as today.

## 10. Checks

`npx tsc --noEmit` · `npm run lint` · `npx tsx --test scripts/*.test.ts` (new:
ticker notes, poster selection, spotlight pick, accord grouping, Noir sets,
meta figures) · `npm run build` · browser pass (agent-browser) phone + desktop,
EN + AR, every page in §9 · Lighthouse on two pages.

## 11. Manual test steps

1. `/collections/signature` — light opener, ticker, manifesto, grid with two
   ingredient posters, Onyx Night spotlight, poster wall, ritual tabs (Onyx
   Night / Ivory Temple / Silk Serenity / Sunlit Citrine), oils, services.
2. `/collections/noir` — dark throughout; two spotlights; night posters.
3. `/collections/gemstone` — tap "Sapphire": other cards dim; colour posters.
4. `/collections/fragrances` — family finder, three acts, Noir act dark.
5. `/collections/woody` — family switcher marks Woody; Wear / Layer / Carry.
6. `/collections/body-care` — two doors; chip "Hair Mist" leaves four cards.
7. `/collections/hair-mist` — gestures timeline; four accord rows with EDP and
   Body Mist prices.
8. `/collections` — chapter rail, chips still filter, chapter bands alternate.
9. Switch to Arabic on each — mirrored, Arabic copy.
10. Admin → Ingredients → edit Frankincense's photo → Signature's poster
    updates without a deploy.

## 12. Staging (one local commit each, self-tested, no push until OK)

- **D1** — shared bands + derivations + tests + **Signature, Noir, Gemstone**.
- **D2** — **Body Care, Body Mist, Hair Mist** (two doors, chips, gestures,
  accord rows).
- **D3** — **Fragrances, scent profiles, `/collections` overview** (family
  finder, acts, Wear/Layer/Carry, chapter rail + bands), Opener/Services on
  Discovery, Gift and merch pages; revalidation; Lighthouse.

## Open notes for the owner

- Hair Mist banner and bottle photographs still read "Room Spray" — the pages
  will show whatever is uploaded; new photographs fix it without code.
- Body mists share one line ("Light · Layerable · Everyday"), hair mists
  another; distinct lines per accord would make the accord rows and card backs
  read better (admin → product subtitle).

## Progress — read this first in a new chat

Branch `feat/pdp-materials-story` (continues Phase 2's branch). Owner approved
the three stages 2026-12-05.

| Stage | State | Commit |
|---|---|---|
| D1 — shared bands, derivations, Signature · Noir · Gemstone | done (local) | see git log |
| D2 — Body Care · Body Mist · Hair Mist | done (local) | see git log |
| D3 — Fragrances · scent profiles · `/collections` | done (local) | see git log |

D1 notes:
- Bands live in `src/components/collections/`; composition in
  `FragranceEdition.tsx` (Signature / Noir / Gemstone / default for any new
  fragrance collection). Rules in `src/lib/collections/derive.ts` (tested).
  Loaders in `src/services/collections.ts` (request-cached).
- `CollectionGrid` gained `inserts` (posters only on the unfiltered,
  featured-order shelf) and accepts `description={null}`.
- `ProductRitual` gained `groups` (accord tabs); "Add both" when two items.
- Grid shows two ingredient posters; the wall shows the rest (≥ 2), so no
  material repeats. Gemstone: a colour poster after every other stone's own
  card; the selector dims posters too.
- Revalidation: product, ingredient and oils saves now re-render the whole
  `/[locale]/collections/[slug]` route.
- `INGREDIENT_PARAM` moved to `src/components/ingredients/ingredient-param.ts`
  (a server component cannot import a value from a `"use client"` module).
- Data note for the owner: the Arabic name of Noir is stored as "نور"
  (means "light").

D2 notes:
- `BodyEdition.tsx` (category / hair / skin shapes) replaces the BODY branch
  of `CategoryView` (the old triptych is gone; `dict.bodyCare.ritual` copy is
  now unused). Two doors use each collection's portrait card image.
- Body Care shelf: `ScopedGrid` (client chips by product type, in place).
- Mists read the pyramid their card prints (`cardPyramid`), so the ticker and
  accord rows have notes although seven mists store none.
- Hair Mist rows: "the same accord in other forms" = namesake EDP + Body Mist,
  live prices. Labels: a mist by its type, a perfume by its concentration
  (also fixed in the ritual tabs, which printed "Attar Oil" / "Parfum").
- Skin gestures are light so ritual · gestures · oils alternate grounds.

D3 notes:
- `/collections/fragrances` → `LibraryEdition` (family finder, one act per
  fragrance collection with one unrepeated poster; Noir's act dark).
- Families → `FamilyEdition` (switcher with the current family marked,
  ticker, Wear / Layer / Carry / Also in the family, materials wall).
  Portraits: one query for all five (`getFamilyPortraits`).
- `/collections` overview keeps the full chips + sort grid; adds a chapter
  rail above it and, after it, the chapters as **doors** (`ChapterPlate`),
  accord tabs, oils, family finder. Deviation from the plan: chapter bands
  with cards were built, then replaced by doors because the full grid
  already shows every product (bands showed each twice, page ~14,000px).
- `CollectionView` (overview + Best Sellers / New) now uses `EditionOpener`
  and ends on the services strip; Discovery / Gift pages end on it too.
- Accessibility: sr-only "The shelf" h2 over product grids (outline
  h1 → h2 → card h3); door links named by their visible text.
- Lighthouse (local `next start`, mobile): Signature perf 70 / a11y 94→95 /
  SEO 100, Body Care perf 73. Untouched pages on the same build score
  65–72 with the same ~3.5 s FCP, so the editions do not regress; the 95
  performance target is a site-wide task (FCP), not this phase's. Remaining
  a11y findings are site-wide: footer link contrast (`text-ground-muted/70`)
  and no `<main>` landmark in the storefront layout.

## Owner adjustments (2026-12-06) — D4

1. **Signature**: the manifesto becomes eyebrow "The chapter" + "Fragrances
   for the hours of the sun, from the first light on resin to the kingship of
   noon." The opener no longer prints a product count (on every edition — the
   number changes as the house grows); flacon and "from" stay. Spotlight is
   **Onyx Night** (Gemstone: **Amber**) — a per-collection preferred slug in
   code, falling back to best seller when that product is missing or sold out.
2. **Gemstone**: the stone selector copies the mockup — a faceted gem in the
   stone's hue, the name in the heading face, the first top note beneath;
   hovered/selected gem lifts and turns. Colour posters carry the same facet
   (large, faint) that turns on hover and turns when their stone is selected;
   posters stay beside their own bottle; they print the price.
3. **Navigation**: every group gets an "All …" first row when the stored menu
   has none — Body Care → "All Body Care" (`/collections/body-care`), Scent
   Profiles → "All Scent Profiles" (new page `/collections/scent-families`).
   Done in the resolver, not by writing the production menu table.
4. **Body Mist** takes the Hair Mist design (gestures timeline + one row per
   accord, linking its Eau de Parfum and Hair Mist), on a light ground.
5. **Scent families as an explorer**: a family section (five portraits +
   that family's Wear / Layer / Carry shelf) that switches in place — only
   the section changes. Each family owns a ground colour taken from its
   banner photograph (Oriental wine, Floral blush, Fresh teal, Woody walnut,
   Gourmand caramel cream), the same on every page it appears: the five family
   pages, the new `/collections/scent-families`, Fragrances and `/collections`.
6. **Accessibility**: one `<main>` landmark in the storefront layout; footer
   small links at full muted contrast.
7. Owner notes: "نور" is Noir's Arabic *name* — keep. "Room Spray" photos are
   being replaced. The terminal's "Cannot send a message through a Bridge…"
   comes from the React DevTools browser extension, not the site.

D4 outcome (2026-12-06, local commit):
- All seven adjustments above are in. Files: `FamilyExplorer.tsx` (client,
  switches in place), `FamilyShelf.tsx`, `FamilySection.tsx`, `FamilyEdition`
  (family pages + `/collections/scent-families`), `.ground-family-*` grounds
  in `globals.css`, `getFamilyShelves` / `getFamilyPortraits` (3 queries for
  all five), `src/lib/collections/gems.ts`, nav resolver "All …" rows,
  `SCENT_FAMILIES_PATH` (+ sitemap, metadata, static params).
- Edition grids hide the "N results" line (no filters there); `/collections`
  keeps it beside its chips.
- Lighthouse (local production build, mobile): Accessibility 100 and SEO 100
  on Signature, Gemstone, Woody, Body Mist, Scent Families. Also fixed on the
  way: footer copyright and cookie-banner link contrast, poster links named by
  their visible text, one `<main>` (account/admin/auth/unsubscribe now use
  plain wrappers inside it).
