# Collections bottle flow — `/collections`, Signature, Gemstone, Noir

Status: **awaiting owner approval** (2026-12-16). Branch `feat/collections-flow`
off `main` 544ced2, worktree `../khem.worktrees/collections-flow`.

## Goal

Replace the opening of the four collection pages with the approved mockup,
**exactly** — layout, colours, glass, timing, fades, titles and every animation:

- Mockup (live): https://claude.ai/artifact/Pzr1JKhhb1oALhWjkEqeuH (version 6)
- Mockup source, committed as the visual spec:
  `prompts/collections-bottle-flow.mockup.html` (the CSS and the JS in it are
  the reference values; images were inlined only for the mockup — `__IMGDATA__`)

| Route | Opening ("hero") | New band under it |
|---|---|---|
| `/collections` | **The Houses** — three houses take turns on one stage; bottles spaced on a dashed arc; hollow house name behind | **Procession** belt (all bottles, looping) + **Doors** (three arches) |
| `/collections/signature` | **Sun Path** — six bottles walk an elliptical arc dawn → night; sky, sun and hollow perfume name change | **Six scenes** (cards with notes on hover) |
| `/collections/gemstone` | **Vitrine** — beam along a glass shelf lights one bottle; room floods with the stone's colour; turning octagon; specimen label | **The cabinet** (six stone cards) |
| `/collections/noir` | **Eclipse** — gold ring moves behind one of two black bottles; smoke canvas; hollow name | **Side-by-side ledger** |

Everything already below the opening stays (grid + filters, ritual, oils,
family finder, posters, manifesto, services, discovery). The mockup's dashed
"existing … stays here" boxes and the "Mockup notes" bands are **not** shipped.

## Skills / docs read

- `AGENTS.md` (design tokens, §8 revalidation, §10 Clerk, workflow)
- `node_modules/next/dist/docs/` — App Router server/client boundaries, `next/image`
- Not needed: `clerk`, `supabase` skill beyond one read query, `ai-sdk`

## Existing code inspected

- `src/app/[locale]/collections/page.tsx` — overview: `CollectionView` + chapters/ritual/oils/family finder
- `src/app/[locale]/collections/[slug]/page.tsx` — FRAGRANCE collections → `FragranceEdition`
- `src/components/collections/FragranceEdition.tsx` — edition bands; opens with `EditionOpener`
- `src/components/ecommerce/CollectionView.tsx` — renders `EditionOpener` hero, then `before`, grid
- `src/components/arrival/BottleStage.tsx`, `ArrivalHero.tsx` — cut-out idiom (`qa-halo`, `qa-floor`, `qa-outline`)
- `src/lib/cutout.ts` — `trimmedCutoutUrl()` (Cloudinary `e_trim`)
- `src/lib/collections/gems.ts` — `GEM_HUE` (stone colours already in code)
- `src/services/product-story.ts` — `getProductStory()` (one query per product)
- `src/components/ecommerce/BagButton.tsx`, `ProductPrice.tsx`, `LocaleLink`, `NavGround`, `Reveal`
- `src/lib/i18n/dictionaries/{en,ar}.ts` → `editions`, `quickAccess`
- DB (read-only, 2026-12-16): Signature 6, Gemstone 6, Noir 2 perfumes, all 14 with
  `bottleCutoutUrl`; collection `sortOrder` today is **Signature 0, Noir 1, Gemstone 2**

## Decisions / assumptions

1. **Data, never invented.** Names, subtitles, notes, prices (via `ProductPrice`,
   so promotions show), descriptions and counts come from the DB. Cut-outs from
   `bottleCutoutUrl` through `trimmedCutoutUrl()`.
2. **House order** on `/collections` follows the admin's collection `sortOrder`
   (today Signature → Noir → Gemstone). The mockup showed Signature → Gemstone → Noir.
   *(Owner to confirm — see the question at the end.)*
3. **Signature hour words** (Dawn, Morning, Noon, Afternoon, Sunset, Night) and the
   six sky/sun colours are a code map keyed by product slug, as in the mockup,
   with Arabic words in `ar.ts`. A Signature product not in the map gets a neutral
   gold sky and no hour word; the order is the map's order, then any others.
4. **Gemstone colours** are the mockup's hues (`#2b4fa8` lapis, `#2fb5ad` turquoise,
   `#c7772a` amber, `#1f8a5b` emerald, `#30449a` sapphire, `#9a8fc4` + iridescent
   opal). They are brighter than `GEM_HUE`, which the stone selector and posters
   use; the flow keeps its own map so those existing bands do not change.
5. **Noir smoke** ships (canvas, 26 soft plumes, off under reduced motion).
6. **Product without a cut-out** → `BottleStage`'s arched photo frame (same rule as
   New Arrival). A house with no products is skipped. Generic fragrance
   collections an editor creates later keep today's `EditionOpener`.
7. **Hollow words**: `/collections` shows the house name (the visible `h1` is
   removed; an `sr-only` `h1` keeps the heading); Signature and Noir show the
   active perfume's name. Every hollow word is JS-fitted to the screen width
   inside the gutters (capped by height), so it never runs off-screen. Latin
   names stay Latin on `/ar` (`ltrIsland`).
8. **Arabic / RTL**: copy translated; the arcs, belt direction and "next" arrows
   mirror under `dir="rtl"`; Latin names keep LTR islands.
9. **No schema change, no migration.** One new read helper fetches cut-outs for
   many slugs in a single query.

## Files likely to change

New:
- `src/components/collections/flow/useAutoFlow.ts` — the shared timer hook (the mockup's `Flow` class)
- `src/components/collections/flow/HollowWord.tsx` — fitted hollow word (client)
- `src/components/collections/flow/HousesFlow.tsx` (client) + `HousesProcession.tsx`, `HousesDoors.tsx` (server)
- `src/components/collections/flow/SunPath.tsx` (client) + `SignatureScenes.tsx` (server)
- `src/components/collections/flow/Vitrine.tsx` (client) + `GemCabinet.tsx` (server)
- `src/components/collections/flow/Eclipse.tsx` (client, incl. smoke canvas) + `NoirLedger.tsx` (server)
- `src/components/collections/flow/palettes.ts` — sky/sun/tone/hour maps (Signature), gem hues (Gemstone)
- `src/components/collections/flow/types.ts` — `FlowBottle` (product card data + cut-out)
- `src/services/bottle-cutouts.ts` — `getBottleCutouts(slugs, locale)` (one `in()` query, `cache()`d)

Changed:
- `src/app/[locale]/collections/page.tsx` — Houses hero above `CollectionView`; procession + doors after the grid's `before`
- `src/components/ecommerce/CollectionView.tsx` — optional `opener` prop to replace `EditionOpener` (default unchanged for every other caller)
- `src/components/collections/FragranceEdition.tsx` — signature/gemstone/noir open with the new hero + band; `default` unchanged
- `src/app/globals.css` — the flow's CSS block (`.flow-*`), translated 1:1 from the mockup
- `src/lib/i18n/dictionaries/en.ts`, `ar.ts` — `collectionsFlow` section
- `src/lib/admin/revalidate.ts` — confirm `/collections` and the three slugs are already re-rendered on product/collection writes (add only if missing)

## Implementation requirements

### Shared engine — `useAutoFlow({ count, ms })`
Exactly the mockup's `Flow`:
- advances every `ms` (Houses 6500, Signature 5200, Gemstone 5000, Noir 7000)
- progress 0→1 via `requestAnimationFrame`, drives the progress bars
- holds on mouse hover and on focus within; stops when < 35 % visible
  (`IntersectionObserver`) or `document.hidden`
- `prefers-reduced-motion: reduce` → starts paused, no timer, no CSS motion
- visible Pause/Play button (WCAG 2.2.2), Prev/Next buttons, ←/→ keys
  (mirrored in RTL), swipe > 50 px
- returns `{ index, progress, paused, go, setPaused, rootProps }`

### Server/client split
- Pages and data stay Server Components. Each hero is one client island that
  receives plain serialisable props (names, subtitles, notes, cut-out URL/alt,
  slug, href, price props). `BagButton` and `ProductPrice` are rendered by the
  server and passed in as `ReactNode` slots per product, so cart and promotion
  logic are untouched.
- **First frame complete without JS**: the server markup renders the first
  item in its final state (text, active bottle, colours), so the page is correct
  before hydration and for crawlers.

### Images
- `next/image`, `trimmedCutoutUrl()`, fixed boxes so nothing shifts.
- Only the first active bottle of each hero is `priority`; every other bottle lazy.
- Absolutely placed bottles: `width: max-content` and `max-width: none` on the
  image (the edge-squeeze bug found in the mockup).

### Per hero — values from the mockup
- **Houses**: grid `4fr 8fr`; bottle stage 480 px (320 px < 900 px) with
  `container-type: size`; slots across 90 % of the width (46 % for two bottles);
  height `min(f·70cqh, f·0.66·slot/ratio cqw)` with `f = 1 − 0.34t²`,
  bottom `8 + 11(1 − t²)`%, ratio by house (0.36 / 0.47 / 0.52); dashed quadratic
  arc; halo per house; enter `translateX(80px) translateY(30px)` → 0 staggered
  `300 + k·90 ms`, exit `translateX(−90px)` staggered `k·45 ms`; three grounds
  cross-fade 1.4 s; hollow house word fades 1.2 s with letter-spacing
  `.02em → .08em` over 2.4 s; tab index with progress bars; copy: eyebrow
  "House I of III", description, two facts (count, price), "Enter {house}".
- **Procession**: houses in order, vertical house label, 70 s linear loop,
  pauses on hover/focus, duplicate set `aria-hidden` + `tabindex=-1`.
- **Doors**: arched cards 520 px (440 px < 900 px), inner hairline, room
  background per house, three bottles fanning out on hover/focus.
- **Sun Path**: stage 560 px (400 px < 900 px); ellipse `rx = 0.44W`, `ry = 150`,
  apex at 80 % (phone: `0.62W`, 70, 86 %, step 34°); step 30°; scales 1 / .5 / .34;
  opacity 1 / .9 / .55; circular offsets with no-transition jump when wrapping;
  sky layers cross-fade 1.6 s; sun disc 460 px (300 px); text ink dark on bright
  skies, ivory at sunset and night; info row: name block · hours tabs + controls ·
  pyramid + price + Add to bag + Discover.
- **Vitrine**: flood radial in the stone hue, octagon SVG turning 60 s, glow,
  large bottle cross-fade, specimen label with corner brackets ("Specimen No. 0X / 06"),
  shelf of six with dimmed bottles (`brightness(.38) saturate(.3)`), beam that
  slides to the active slot, one progress line across the shelf.
- **Eclipse**: two bottles, lit one full, the other `brightness(.16)`; corona ring
  slides 1.8 s; hovering a bottle (mouse) moves the light; smoke canvas; NOIR
  heading; lede + controls + price/Add/Discover bar.
- **Hollow word fitting**: measure each word at its final letter-spacing; size =
  `min((W − gutter) / width@100px · 100, heroHeight · cap)`; caps .5 / .42 / .42;
  re-fit on resize and `document.fonts.ready`.

### Bands under each hero
Six scenes (Signature), six stone cards (Gemstone), ledger (Noir) exactly as in
the mockup; links go to each product's page via `productHref()`.

### Copy (EN + AR, `collectionsFlow` in both dictionaries)
Eyebrows, "House {n} of {total}", "Compositions", "Each, 50 ml" (only if every
product in the house is 50 ml; otherwise omit), "Enter {name}", procession
heading and lede, door lines, hour words, "Specimen No.", band headings and
ledes, control labels (Previous, Next, Pause, Play). Arabic per
`arabic-content-rules`: simple فصحى, Noir = نور.

## Security
Read-only display. No new actions, routes or env vars. The cut-out query uses the
existing server Supabase client and only public columns. No user input reaches
the DB. Add to bag goes through the existing `BagButton` path.

## Acceptance criteria
- The four openings match the mockup side by side at 1440 px and 390 px.
- Every animation, fade, colour and timing above is present; reduced motion shows
  still, complete pages with working controls.
- No overlap of bottles on `/collections` at any width 320–1920 px; both edge
  bottles the same size.
- Hollow words never leave the screen.
- EN and AR both correct; RTL mirrored.
- Promotions show through `ProductPrice`; Add to bag works from every hero.
- LCP image is the first active bottle; CLS ≈ 0; no console errors.
- `tsc`, `eslint`, `next build` pass. Grid, filters and existing bands unchanged.

## Checks to run
`npx tsc --noEmit` · `npm run lint` · `npm run build` · local run on the four
routes (EN + AR, desktop + phone widths) · Lighthouse on `/collections/signature`.

## Manual test steps (owner)
1. Open `/collections`: houses rotate every ~6.5 s; hover stops; Pause works; tabs jump.
2. Scroll: the procession moves and stops on hover; click a bottle → product page.
3. Hover a door → its bottles fan out; click → the collection.
4. `/collections/signature`: the sun path moves, the sky changes, text stays readable; Add to bag adds the right bottle.
5. `/collections/gemstone`: the beam moves along the shelf; the room colour changes; tap a shelf bottle.
6. `/collections/noir`: the light moves between the two bottles; hover the other bottle on a computer.
7. Repeat on a phone and in `/ar`.
8. Turn on Reduce Motion (OS setting): nothing moves on its own; buttons still step through.

## Delivery
Staged commits on `feat/collections-flow` (engine + Houses → Signature → Gemstone →
Noir → copy/AR → audit), self-tested on localhost, **not pushed** until the owner says OK.

## Outcome (2026-12-17)

Approved by the owner ("go ahead", house order = the mockup's). Built on
`feat/collections-flow`, committed locally, **not pushed**.

- Engine `useAutoFlow` (timer, hover/focus hold, off-screen and hidden-tab
  stop, reduced motion, pause, keys and swipe mirrored on `/ar`); text swap and
  exit timing live in the step function, not in effects.
- `/collections`: The Houses (order fixed Signature → Gemstone → Noir via
  `HOUSE_ORDER`, any new fragrance collection after), procession, doors; the
  existing chapter rail, grid, chapters, ritual, oils and family finder follow
  unchanged. `CollectionView` gained `opener` + `navGround` (defaults unchanged).
- Signature / Gemstone / Noir: SunPath + scenes, Vitrine + cabinet, Eclipse +
  ledger replace `EditionOpener`; every band after is unchanged.
- Cut-outs: one query (`getBottleCutouts`), arched photo fallback.
- Copy: `collectionsFlow` in `en.ts` / `ar.ts`, with Arabic count forms (dual).

Deviations from the mockup, each deliberate:
1. Signature's dashed path draws only the arc above the horizon — the lower
   half of the ellipse crossed the perfume's name.
2. Real data replaced mockup assumptions: Signature and Noir are **100 ml**
   (the mockup said 50 ml); prices follow the visitor's currency.
3. Gemstone specimen line is "Gemstone · 50 ml" (the mockup's short form).
4. Bottles in The Houses link to the product; the button links to the house.

Fixes found while testing: hollow words were measured before the heading face
loaded and mid-transition (probe inherited the letter-spacing animation) →
re-fit on `loadingdone`, probe excluded from transitions; Latin names stay in
capitals on `/ar`.

Checked: `tsc` (only the pre-existing generated-image types missing in a fresh
worktree), `eslint` on all touched files, `next build` (277 pages), the four
routes at 1440 px and 390 px in EN and AR (no horizontal overflow), add to bag
from Noir opens the bag with the right bottle. Not measured: Lighthouse.

**Admin control (2026-12-17):** the art direction in `flow/palettes.ts` is now the design default. The admin overrides it per house and per perfume (Admin → Collections → *collection* → Collection flow). See `prompts/collections-flow-admin.md`; migration 0119.
