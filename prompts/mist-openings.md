# Mist openings — Hair Mist, Body Mist, Body Care

Status: owner approved the mockup and said "go ahead, finish this task" (2026-12-17).
Branch `feat/mist-openings` off `origin/main` ec2c1c7, worktree
`../khem.worktrees/mist-openings` (the main folder is busy with a testing session).

## Goal

Give the three body-care pages animated openings in the family of the collection
flows (`prompts/collections-bottle-flow.md`, `prompts/collections-rotunda.md`),
exactly as the approved mockup:

- Mockup (live): https://claude.ai/artifact/BtNuAjwJC48Z2EGU7fqdhg (version 3)
- Source, the visual spec: `prompts/mist-openings.mockup.html` (images are the
  placeholder `__IMGDATA__`)

| Route | Opening |
|---|---|
| `/collections/hair-mist` | **The Trail** — dark; a canvas wind of fine strands in the accord's colour, gathered on the left and fanning right; the chosen bottle centre with a mist trail drifting downwind; the three waiting bottles stand small on the left; on change a gust carries the old bottle out right and the next steps forward. |
| `/collections/body-mist` | **The Hammam** — ivory stone; star skylights and light shafts; four arched steamed panes, one per mist; the chosen pane widens and its frost clears; condensation drops on the other panes, now and then one runs down; soft steam. Numeral **and name** printed under each arch, in front of the glass (owner comment, v3). |
| `/collections/body-care` | **The Threshold** — one stage split by a draggable seam: the Trail's dark room left (hair mist), the Hammam's stone right (body mist in its arch); the strands become mist drops as they cross the seam; two buy rows (hair, body). Band under it: the **accord ledger** (one row per accord, hair mist ↔ body mist, split dark/ivory). |

Everything already on the pages below the opening stays.

## Skills / docs read

- `AGENTS.md` (tokens, §8 revalidation, §10 Clerk, workflow)
- `node_modules/next/dist/docs/` — server/client boundary, `next/image`
- Not needed: `clerk`, `ai-sdk`; `supabase` only for one read-only check of the
  eight mists (names, prices, cut-outs) — no schema change.

## Existing code inspected

- `src/components/collections/BodyEdition.tsx` — shapes `category` / `hair` / `skin` / `range`; each opens with `EditionOpener`
- `src/components/collections/flow/*` — `useAutoFlow`, `HollowWord`, `FlowControls`, `FlowBottleImage`, `Pyramid`, `build.ts` (`toFlowBottles`), `copy.ts`, `Rotunda.tsx` (closest model)
- `src/app/globals.css` — the `.kf` block (tokens, buttons, controls, hollow words, pyramid, Rotunda info row), `@property --accent/--atmos`
- `src/lib/product-card.ts` — `accordKey()`, `cardPyramid()`; `src/lib/collections/derive.ts` — `accordsFor()`
- `src/lib/i18n/dictionaries/{en,ar}.ts` — `collectionsFlow`, `editions.body`, `product.productTypes`
- `src/lib/admin/revalidate.ts` — the three body-care paths are already re-rendered on product/collection writes (no change)
- DB (read-only, 2026-12-17): 4 hair mists (490 EGP, 100 ml), 4 body mists (390 EGP, 100 ml), all 8 with `bottleCutoutUrl`; accords Ivory Temple, Onyx Night, Silk Serenity, Sunlit Citrine

## Decisions / assumptions

1. **Data, never invented.** Names, descriptions, notes (`cardPyramid()` — own,
   else the namesake perfume's), prices (`ProductPrice`, so promotions show),
   cut-outs (`toFlowBottles()` → `trimmedCutoutUrl()`), stock (`BagButton`).
2. **Order** = the page's catalogue order (`sortOrder`), as the mockup.
   The Threshold groups by `accordKey(name)` and keeps an accord only when both a
   hair mist and a body mist exist; order follows the hair mists.
3. **Accord colours** are design data in `flow/mist-palettes.ts`, keyed by accord
   (`accordKey`): hair tint + atmosphere, body room + ink. An accord not in the map
   gets KHEM gold / warm stone. No admin control in this task (follow-up: the
   Collection flow panel could expose them like the Rotunda's light colour).
4. **Fallbacks.** A page whose mists have no cut-out at all, or with no products,
   keeps today's `EditionOpener`. The Threshold needs at least one complete pair,
   else the opener stays. Any other body collection (`range`) is unchanged.
5. **Bands.** The mockup's hair "gesture" band and body "one accord, two mists"
   band are **not** added: the pages already carry the same content (`Gestures`
   timeline and `AccordRow`, which links each mist's perfume and sibling mist).
   Adding them would print it twice. The Body Care ledger is new and ships.
6. **Motion.** Same engine as every flow: 6 s, hold on hover/focus, stop
   off-screen / hidden tab, Pause/Prev/Next, ←/→ and swipe (mirrored on `/ar`),
   reduced motion = still frame, nothing moves on its own. Canvases draw only
   while on screen; under reduced motion they draw one still frame.
7. **RTL.** Copy translated (`arabic-content-rules`: معطّر الشعر / معطّر الجسم);
   Latin names stay LTR; the wind and queue mirror on `/ar`; the seam's
   dark/light sides stay as designed (hair left) but the controls mirror.
8. **No schema change, no migration, no new route or action.**

## Files

New:
- `src/components/collections/flow/mist-palettes.ts` — accord colours (pure)
- `src/components/collections/flow/mist-canvas.ts` — strand + drop drawing helpers (client)
- `src/components/collections/flow/MistTrail.tsx` (client)
- `src/components/collections/flow/MistHammam.tsx` (client)
- `src/components/collections/flow/MistThreshold.tsx` (client)
- `src/components/collections/flow/MistLedger.tsx` (server)

Changed:
- `src/components/collections/BodyEdition.tsx` — hero per shape, ledger after the doors on `body-care`
- `src/app/globals.css` — `.km-*` block (scoped under `.kf`), translated from the mockup
- `src/lib/i18n/dictionaries/en.ts`, `ar.ts` — `collectionsFlow.mists`

## Implementation requirements

- Server builds `FlowBottle[]` (`toFlowBottles` with empty overrides), replaces
  `top/heart/base` with `cardPyramid()`, and hands plain props plus a `tint`
  record to each client island. Description = the product's own.
- First frame complete without JS: first mist active, all text present.
- `next/image` only via `FlowBottleImage`; only the first active bottle is
  `priority`; every other lazy; fixed heights so nothing shifts.
- Values from the mockup: Trail stage 620 px (430 px < 900), active 420 px
  (250), queue 150 px (92) at 30/20/11.5 % (24/14/6), exit to 90 % with fade,
  84 strands, 46 motes; Hammam stage 640 px (470), arches 440 px (320),
  min(1120px, 94%), active flex 2.3, bottle 74 % / 62 % of pane, 70 drops per
  pane, runner every 1.1–2.5 s; Threshold stage 660 px (470), seam 22–78 %,
  bottles ±17 % of width from the seam, 400 px (210), arch 270×480 (140×270),
  70 strands, 120 motes, idle breath ±1.8 %.
- The seam is a real `role="slider"` (pointer drag, ←/→ keys, `aria-valuenow`,
  `aria-valuetext`); its keys do not step the carousel.

## Security

Read-only display. No new actions, routes, env vars or queries beyond the
existing cut-out read. Add to bag goes through `BagButton`.

## Acceptance criteria

- The three openings match the mockup at 1440 px and 390 px.
- Names under every Hammam arch are legible over the frost.
- Reduced motion: stills, controls still step, canvases static.
- No horizontal scroll 320–1920 px; `/ar` reads right to left with Latin names intact.
- `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` pass.

## Checks

`npx tsc --noEmit` · `npm run lint` · `npm test` · `npm run build`

## Manual test steps

1. In the worktree: `npm run dev` (port 3001 if 3000 is busy), open
   `/collections/hair-mist`, `/collections/body-mist`, `/collections/body-care`
   and their `/ar/...` versions.
2. Watch one full cycle (4 × 6 s); hover to hold; Pause/Play; ←/→; swipe on a phone.
3. Body Care: drag the seam handle, then focus it and use ←/→.
4. Add to bag from each opening; the bag opens with the right mist and price.
5. macOS Reduce motion on → reload: nothing moves, controls still step.
6. Narrow to 390 px: no sideways scroll, names under the arches readable.

## Outcome

Built 2026-12-17 on `feat/mist-openings` (local commit, not pushed).

- All three openings render from live data at 1440 px and 390 px; no sideways
  scroll; `/ar` mirrors the wind and queue, and the ledger keeps hair on the dark half.
- Checked in a real browser (Chrome over DevTools): the timer advances; reduced
  motion starts paused with Play showing; the seam moves by drag (50 → 29 %)
  and by ←/→ (50 → 56 %) without stepping the carousel; Add to bag on Body Care
  opens the bag with Ivory Temple Hair Mist at its price.
- **Deviation from the mockup:** the frost left round a wiped pane (and the
  Threshold's arch) is a soft white vignette, not a masked backdrop blur. Chrome
  blurred the whole pane through the mask, so the "clear" bottle stayed soft.
- **Arabic:** letter-spacing and capitals are switched off for Arabic text in
  these sections (they split the joined letters); the volume uses `formatVolume()`.
- Checks: `tsc` clean (only the existing `@/public` image-type errors a fresh
  worktree shows before `next-env.d.ts` exists), `eslint` clean, `next build`
  passes, `scripts/*.test.ts` 123 pass + `merchant-feed` 24 pass under
  `--conditions=react-server` (without it `server-only` throws on import; this
  change touches nothing that test imports).
- The dev overlay's "1 Issue" is React's dev-only `eval` / CSP notice. It shows
  on existing pages such as `/collections/noir` too.
- Follow-ups: accord colours could join the admin Collection flow panel; the
  Rotunda's Arabic title has the same letter-spacing issue fixed here for the
  mist sections.
