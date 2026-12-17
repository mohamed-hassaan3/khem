# The Rotunda: the animated opening for any new collection

On 2026-12-17 the owner chose the "one for all" option and approved the mockup: https://claude.ai/artifact/UxWy8SJjqW7KGnLPSQocNS. Its source is `prompts/collections-rotunda.mockup.html`; images there are the placeholder `__IMGDATA__`. This builds on `prompts/collections-bottle-flow.md` and `prompts/collections-flow-admin.md`.

## Goal

Any fragrance collection without an opening of its own gets the Rotunda automatically, with no code change. Today that means anything except Signature, Gemstone and Noir.

The Rotunda works like this:
- The collection's bottles stand in a slowly turning ring, seen in perspective.
- The front bottle stands in a beam and a pool of light in its own colour.
- The others recede: smaller and darker the further back they stand.
- The collection's name is the large outlined word behind the ring.
- An information row sits below:
  - left: the perfume's number, name and subtitle;
  - centre: progress ticks and the previous, pause and next controls;
  - right: Top, Heart and Base (two notes each), the price, Add to bag and Discover.

The mockup is the visual spec: colours, type, spacing, depth, beam, pool, floor, timing and the phone layout. Only the mockup's own control bar and the "How it works" section are left out.

## Skills read

- `AGENTS.md`
- `.agents/skills/supabase`: no schema change is needed. The new per-perfume field lives in the existing `flowStyle` jsonb.
- `node_modules/next/dist/docs/` (server/client boundary)

## Existing code inspected

- `FragranceEdition.tsx`:
  - `editionOf()` returns `"default"` for any other slug, which today gets `EditionOpener` (the banner) on an ivory page;
  - `top = flowHero ?? opener`.
- The flow engine:
  - `useAutoFlow` (timer, hold, off-screen and tab pause, reduced motion, keys and swipe, RTL);
  - `HollowWord`, `FlowControls`, `FlowBottleImage`, `Pyramid`;
  - `BagButton`, `ProductPrice`, `LocaleLink`.
- Admin overrides:
  - `flow-style.ts` (`bottleFlowStyleSchema`, `resolveBottleLook`, `stripBottleStyle`);
  - `CollectionFlowPanel`, where an "other" collection shows position only today;
  - `palettes.ts`, where the atmosphere and `HOUSE_FALLBACK` live.
- The `.kf-*` CSS block at the end of `globals.css`, and the `collectionsFlow` dictionaries (EN and AR).

## Decisions

1. **Which collections get it.** Every fragrance collection whose edition is `"default"` and that has at least one perfume. With no perfumes, the banner opener stays.
   - Signature, Gemstone and Noir keep their own openings.
   - The rest of the page below the opening is unchanged.
2. **Colours.** The house's atmosphere colour tints the room and floor. Each perfume's new light colour drives its beam, pool and front glow.
   - **Atmosphere default:** `#3a3226`, a warm dark bronze close to `HOUSE_FALLBACK`.
   - **Light colour default:** KHEM gold `#c8a96a`.
   - Both colour changes fade over 1.4 s, as in the mockup.
3. **New admin field.** "Light colour" per perfume, stored as `light` in `"Product"."flowStyle"`.
   - It uses the same hex validation and is stripped when it equals the default.
   - The panel shows it only for collections that use the Rotunda, with a live swatch of the beam.
   - No migration is needed.
4. **Ring geometry.** As in the mockup:
   - the radius grows with the number of bottles;
   - back bottles sink further on a phone;
   - brightness and saturation fall with depth;
   - a single bottle simply stands in the beam.

   The ring is placed with JavaScript per frame (an eased tween toward the target angle), always turning the short way round. Under reduced motion it jumps straight to the target.
5. **The page around it.** It goes dark like Noir: the header ground is obsidian. Below the opening the page stays ivory as today.
6. **Text.** New dictionary keys in EN and AR:
   - eyebrow "The collection" / «المجموعة»;
   - carousel label;
   - "Choose a perfume";
   - "{n} of {total} · {name}".

   Perfume names stay Latin and in capitals in Arabic (`displayCaps`), as on the other openings.
7. **Accessibility:**
   - the section is a carousel region, with an h1 for the collection name;
   - the bottles are buttons, and the ticks are tabs;
   - the information row announces changes politely (`aria-live`);
   - pause is visible (WCAG 2.2.2).

## Files likely to change

- `src/components/collections/flow/Rotunda.tsx`: **new** client component.
- `src/lib/collections/flow-style.ts`:
  - `light` added to the schema, to `resolveBottleLook()` (a `light` value on `BottleLook`) and to `stripBottleStyle()`;
  - a `rotundaAtmosphere()` resolver.
- `src/components/collections/flow/palettes.ts`: `ROTUNDA_DEFAULT` (atmosphere and light).
- `src/components/collections/flow/types.ts`: only if `BottleLook` needs it.
- `src/components/collections/FragranceEdition.tsx`:
  - `"default"` with perfumes now builds the flow bottles and renders the Rotunda;
  - the header ground becomes obsidian;
  - the house override is read for the atmosphere.
- `src/components/admin/CollectionFlowPanel.tsx`: the "Light colour" field for Rotunda collections.
- `src/app/globals.css`: a `.kf-ro` block, plus its phone and reduced-motion rules.
- `src/lib/i18n/dictionaries/en.ts`, `ar.ts`: `collectionsFlow.rotunda`.

## Implementation requirements

- Pixel-match the mockup at 1440 px and 390 px:
  - stage height 600 / 420 px;
  - perspective 1500 / 900;
  - bottle height 330 / 190 px;
  - beam 380 / 240 px;
  - pool and floor ellipse;
  - plinths;
  - grain;
  - the hollow word fitted to the screen (`HollowWord`);
  - the head eyebrow and h1 at the top.
- Timing: 6000 ms per perfume. The text swaps at 380 ms. The colour fade is 1.4 s.
- Built from the shared engine, not re-implemented:
  - `useAutoFlow` for timing, keys, swipe, hold and off-screen pause;
  - `FlowBottleImage` for cut-outs (trimmed), with the arched-photo fallback;
  - `Pyramid`, `ProductPrice`, `BagButton`, `FlowControls`.
- No horizontal scroll in EN or AR. RTL mirrors the turning direction.
- Plain data only crosses to the client: bottles with their resolved `look`, and the atmosphere as a string.

## Security requirements

- **Admin save:** the `light` value is validated by the existing zod hex rule, on the server, inside `updateCollectionFlow` (`requireAdmin()` first). It reaches CSS only as a normalised `#rrggbb`.
- **Untouched:** pricing, stock, checkout and auth code. Add to bag goes through the existing `BagButton`.

## Acceptance criteria

- A fragrance collection other than the three shows the Rotunda with its own perfumes. That holds for 1, 2, 3 and 6 or more bottles.
- Signature, Gemstone and Noir are unchanged.
- With no admin colours set, the room is bronze and the light is gold. Setting the atmosphere and a perfume's light colour in the admin changes them after Save.
- Hover, focus, pause, arrows and swipe work. It stops off-screen. Under reduced motion nothing moves on its own.
- EN and AR both work, at 1440 and 390 px, with no horizontal scroll.
- `tsc`, `eslint` and `npm run build` pass.

## Checks to run

- `npx tsc --noEmit`, `npx eslint` on changed files, `npm run build`.
- **The logic test, extended for `light`:** default, override, strip and invalid hex.
- **Browser:** no live collection uses the Rotunda yet. I'll check it by temporarily rendering it on a local-only route with existing perfumes, then removing that route. **Nothing will be written to the database**, and no test collection will be created on production.

## Manual test steps (after implementation)

1. Run `npm run dev` in the worktree.
2. Create a new fragrance collection in the admin, add 2 or more perfumes with cut-out photos to it, and open `/collections/<its-slug>`. The Rotunda turns.
3. In Admin → Collections → *your collection* → Collection flow:
   - set an atmosphere colour and a light colour for one perfume, and save;
   - reload the page and see the new colours;
   - press "Use the design" and save.
4. Try hover, Pause, the arrow keys, a swipe on your phone and `/ar/collections/<slug>`.
5. Check Signature, Gemstone and Noir are unchanged.

## Outcome (2026-12-17)

Built as planned: `flow/Rotunda.tsx`, the `.kf-ro` CSS block, `light` in `Product.flowStyle`, `ROTUNDA_DEFAULT`, `rotundaAtmosphere()`, a "Light colour" field in the admin panel, and the `collectionsFlow.rotunda` text in EN and AR. No migration.

Deviations:
- **The outlined name is capped** at about 11.5 % of the stage height, so at 1440 px it is about 100 px, as in the mockup. The shared full-width fit used on the other openings made it much larger than the approved design.
- **The floor's centring sits inside its `transform`.** The CSS build drops a separate `translate` next to a `transform`, the same issue found earlier on the bottles of /collections.

Verified:
- **Browser, through a temporary local-only page** (`/rotunda-preview`, never committed) using existing perfumes:
  - 6 bottles at 1440 and 390 px match the mockup;
  - a single bottle is centred, with no ticks or controls;
  - 2 bottles get 2 ticks with the controls;
  - Arabic at 390 px has no horizontal scroll.
- **The three existing openings are unchanged:** Signature, Gemstone and Noir still render their own.
- **Logic test:** all checks pass, including six new ones for `light` (gold default, override, strip, bad value refused) and the room colour.
- **Design strings:** the CSS for the original design is still identical.
- **Checks:** `tsc` and `eslint` pass. `npm run build` generated all 277 pages, and `@property --accent` / `--atmos` survive the build.

Not done: nothing was written to the database. A real collection with the Rotunda gets its first look when the owner creates one.
