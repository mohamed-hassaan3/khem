# Collections flow — admin control

Owner request, 2026-12-17: "add to admin". This follows `prompts/collections-bottle-flow.md`, which was built on `feat/collections-flow`.

## Goal

The admin should control the art direction of the collection flows, which is fixed in code today (`src/components/collections/flow/palettes.ts`). That covers:

- the order of the houses;
- each house's colour and the bottles shown in its door;
- each perfume's place in its flow;
- for Signature, each perfume's time of day, sky, sun, text colour and scene tone;
- for Gemstone, each perfume's stone colour.

**Nothing changes visually when this ships.** The designed values stay in code as defaults, and the admin overrides them field by field. If the owner clears a field, the page goes back to the designed value.

## Skills read

- `AGENTS.md`
- `.agents/skills/supabase` (column grants, schema cache reload)
- `node_modules/next/dist/docs/` (Server Actions and the server/client boundary, as the existing admin uses them)

## Existing code inspected

- **`flow/palettes.ts`**
  - Per house: `HOUSE_ORDER` and `HOUSE_STYLE` (ground, glow, ratio, room, door).
  - Signature: `SUN_PATH` (hour, ink, sky, sun, tone).
  - Gemstone: `VITRINE_ORDER`, `VITRINE_HUE`, opal iridescence.
  - Noir: `NOIR_ORDER`.
  - Ordering: `flowOrderOf()`.
- **Code that uses them:**
  - `HousesFlow.tsx` and `HousesBands.tsx` (Procession, Doors);
  - `SunPath.tsx`, `Vitrine.tsx`, `Eclipse.tsx`, `EditionBands.tsx`;
  - `FragranceEdition.tsx`;
  - `app/[locale]/collections/page.tsx`.
- **Admin screens and actions:**
  - `app/[locale]/admin/collections/[slug]/page.tsx` (shows `CollectionForm`, then the danger zone);
  - `src/actions/admin/catalog.ts`, where `requireAdmin()` comes first, then zod, then `getSupabaseAdmin()`, then a `console.log` of the actor, then `revalidateCollection()`.
- **Grants and schema:**
  - `Product` uses column-level grants, so every new column must be re-granted (pattern in `0086_product_story_media.sql`).
  - `Collection` uses a table-level grant.
- **Migrations:** `main` ends at 0113. 0114–0118 are taken (payment reminders, email banners), so this migration is **0119**.
- **Unchanged:** the cut-out photo per perfume is already editable in the product's story editor (`ProductStoryEditor`).

## Decisions

1. **Storage.** One `jsonb` column on each table: `"Collection"."flowStyle"` and `"Product"."flowStyle"`.
   - Both are nullable, with `check (jsonb_typeof(...) = 'object')`.
   - Zod validates them on write and on read. An invalid stored value is logged and ignored, so the page falls back to the designed defaults instead of breaking.
   - The columns are additive: old code ignores them.
2. **No seed data.** Defaults stay in `palettes.ts`. On save, the server drops any value equal to the designed default for that slug, so the database holds only real overrides.
3. **Designed values become structured.** Each sky is stored as top, middle and middle-stop, plus bottom. The sun is a core colour with alpha and a glow colour with alpha. The CSS strings are built from these and must come out **character-for-character identical** to today's, which a unit-style check confirms.
   - When the admin changes a colour, the stops and alphas are kept.
   - A brand-new perfume gets the standard stops: 0 / 50 / 100 %, sun .95 / .45.
4. **House colour.** One "Atmosphere colour" per house overrides the ground, the glow and the door room, all built from that colour with Signature's formulas.
   - When empty, the house keeps its designed gradients. Gemstone's many-coloured ground is one of these.
5. **Order on /collections:**
   - the admin's "Position in The Houses", if set;
   - otherwise the designed order (Signature, Gemstone, Noir);
   - otherwise the collection's existing `sortOrder`.

   This does not touch `sortOrder`, so the menu and the chapter list keep their order.
6. **Order within a house:** the perfume's "Position in the flow", otherwise the designed order, otherwise the product's `sortOrder`. The edition's product grid keeps its own order.
7. **Show in The Houses.** A per-house switch (default on) can take a house out of the /collections opening, the procession and the doors. Its own page is unaffected.
8. **Unchanged by design:**
   - **Which opening a collection gets** (sun path, vitrine, eclipse) stays tied to the edition (slug). The whole edition page is built around it today.
   - **Section headings and eyebrow lines** stay in the English and Arabic dictionaries.
   - **Bottle proportion (`ratio`)** stays in code. It is geometry, not styling.
9. **One screen.** A new "Collection flow" panel on each fragrance collection's admin page lists that collection's perfumes with their fields. The product form is not touched.

## Files likely to change

- `supabase/sql/0119_collection_flow_style.sql`: **new**. Adds the two columns and their checks, re-grants Product's columns except `costInCents`, and runs `notify pgrst, 'reload schema'`.
- `src/lib/collections/flow-style.ts`: **new**.
  - Zod schemas for both styles.
  - A hex-colour validator.
  - Types.
  - `resolveHouseStyle()`, `resolveSunStop()`, `resolveStoneHue()` and `flowOrder()`, which merge designed defaults with overrides.
- `src/components/collections/flow/palettes.ts`:
  - designed values become structured;
  - CSS strings are built from them;
  - exports stay as they are, or become thin wrappers.
- `src/services/collection-flow.ts`: **new**.
  - `getFlowStyles(collectionSlugs, productSlugs)` makes one query per table through `getSupabasePublic`.
  - Wrapped in `cache()` and zod-parsed; logs on error.
- **Readers** take the resolved values in their props instead of looking up `palettes.ts`. Client components receive plain strings, never the merge logic.
  - `flow/build.ts`, `flow/types.ts`;
  - `HousesFlow.tsx`, `HousesBands.tsx`, `SunPath.tsx`, `Vitrine.tsx`, `Eclipse.tsx`, `EditionBands.tsx`;
  - `FragranceEdition.tsx`, `app/[locale]/collections/page.tsx`.
- `src/services/admin/catalog.ts`: reads the flow style and the house's products for the panel.
- `src/actions/admin/catalog.ts`: new `updateCollectionFlow(slug, input)`.
  - `requireAdmin()` is the first statement.
  - Zod validation.
  - Each product slug is checked to belong to this collection.
  - Writes both columns.
  - Logs the actor.
  - `revalidateCollection(slug, categorySlug)`.
- `src/components/admin/CollectionFlowPanel.tsx`: **new** client form.
- `app/[locale]/admin/collections/[slug]/page.tsx`: shows the panel for fragrance collections only.
- `prompts/collections-bottle-flow.md`: a pointer to this file in its Outcome section.

## Implementation requirements

### Admin panel: "Collection flow" (on `/admin/collections/[slug]`, fragrance collections)

**House section**

- Show in The Houses (switch).
- Position in The Houses (number, may be empty).
- Atmosphere colour: a colour picker plus a hex field, with "Use the design" to clear it.
- Door bottles: Left, Centre and Right, each a select of this collection's perfumes. Left and Right may be "None"; Centre is required.
- A live preview of the door arch in the chosen colour.

**Perfume rows**, one per perfume in this collection, in flow order:

- Thumbnail (cut-out or photo), name, and a link to the product's story editor for the cut-out.
- Position in the flow (number).
- Signature only:
  - Time of day: Dawn, Morning, Noon, Afternoon, Sunset, Night, or None (labels from the dictionary).
  - Text colour on the sky: Dark or Light.
  - Sky: top, middle and bottom colours.
  - Sun colour.
  - Scene tone.
  - A live sky strip showing the gradient and sun as the page draws them.
- Gemstone only:
  - Stone colour.
  - Iridescent (on for opal).
  - A live swatch.
- Noir and other collections: position only.

**Behaviour**

- Each field shows the effective value: an override, or the design value marked "Design".
- Each group has a "Use the design" reset.
- One Save button for the panel, using the existing admin notice and toast components (`AdminResultNotice` / `AdminFailureToast`).
- Field errors appear under the field.
- The Save button is disabled while saving.
- The panel matches the admin's existing luxury style: ground tokens, `font-heading` labels, Lucide icons at 1.25 stroke, and no default browser focus rings. It works at phone width with no sideways scroll.

### Storefront

- The resolved styles feed every flow surface:
  - /collections: opening, procession and doors;
  - Signature: the sun path and the scene cards;
  - Gemstone: the vitrine and the cabinet;
  - Noir: the order of the eclipse and the side-by-side comparison.
- A missing or invalid override always falls back to the design.
- A hidden house is left out of the three /collections bands. Its own page still renders its flow.
- One database round trip per page for the styles, cached per request.

## Security requirements

- `updateCollectionFlow` calls `requireAdmin()` first. A failure is a 404, as everywhere else in the admin.
- Inputs are validated by zod on the server:
  - colours must be `#rgb` or `#rrggbb`, lower-cased on save;
  - time of day and text colour are enums;
  - positions are integers from 0 to 999;
  - door slugs must belong to the collection.

  Colours are only ever placed into CSS built from validated hex values, never as free text, so no CSS injection is possible.
- Writes go through `getSupabaseAdmin()` and reads through the publishable key. `costInCents` stays ungranted.
- No pricing, stock, checkout or auth logic is touched.

## Acceptance criteria

- After migration 0119 and deploy, every flow page looks exactly as it does today, both before and after an empty Save.
- The generated CSS strings match today's strings exactly.
- Changing a perfume's sky colour updates the Signature page after Save, with no redeploy.
- Changing the atmosphere colour, the door bottles, the house position or a perfume's position updates /collections and the collection page after Save.
- "Use the design" restores the original look.
- Turning off "Show in The Houses" removes that house from the three /collections bands, and its page still works.
- A new perfume added to Signature shows in the flow with the standard style. Once given a time of day and colours in the panel, it shows them.
- English and Arabic both work, with no horizontal scroll at 390 px on the admin panel or the storefront.
- `tsc`, `eslint` and `npm run build` pass.

## Checks to run

- `npx tsc --noEmit`
- `npx eslint` on changed files
- `npm run build`
- A node check that the generated default CSS strings equal today's strings
- Browser check (agent-browser) of the admin panel and the four storefront pages, in EN and AR, at desktop and phone sizes

## Manual test steps (after implementation)

1. Apply `supabase/sql/0119_collection_flow_style.sql` in the Supabase SQL editor. It reloads the schema cache itself.
2. In the worktree, run `npm run dev`. Sign in as the test admin from `.env.local`.
3. Open **Admin → Collections → Signature**. Scroll to **Collection flow** and press Save without changes. Then check that `/collections/signature` is unchanged.
4. Change Crimson Sun's sky top colour and press Save. Reload `/collections/signature`, wait for Crimson Sun, and check the new sky. Press "Use the design", Save, and check it's back.
5. Change Signature's atmosphere colour and door bottles, and set its position in The Houses to 3. Check `/collections`: Signature comes last, with the new glow and door.
6. Open **Gemstone** and change Emerald's stone colour. Check the vitrine.
7. Open **Noir** and swap the positions of Kyphi and Mendesian. Check the eclipse and the side-by-side comparison.
8. Turn off "Show in The Houses" for Noir. Check `/collections`, then turn it back on.
9. Repeat a check on `/ar/collections`.

## Outcome (2026-12-17)

Built as planned. Deviations and findings:

- **Migration number is 0119, not 0118.** `0118_email_banners.sql` (commit 9bbb6f4, email banners) was already applied to production.
  - 0119 was **applied to production on 2026-12-17**, with the owner's OK. Its own checks passed (anon can read `flowStyle` and still cannot read `costInCents`), and the schema cache was reloaded.
  - The production migration history now runs to 0119, so a branch with 0114–0118 must be merged before `npm run db:migrate` works from `main` again.
- **Positions are exact.** A position the admin sets is that item's real place: Signature set to 3 is third. The others keep the design's order around it. In the first build, positions only competed with the design's numbers.
- **The Signature "Sun" picker** sets the sun's core and halo to one colour and keeps the designed strengths.
- **Panel details:**
  - the perfume cards follow the flow order;
  - thumbnails are the trimmed cut-outs;
  - field errors are keyed `bottles.<k>.style.<field>`;
  - before 0119 is applied, the panel says the migration is missing.

Verified:

- **CSS strings:** a script confirms the generated design CSS is identical to the pre-refactor strings for every perfume, stone and house.
- **Logic test (21 checks):** house and perfume order, hide, door, atmosphere, "none" hour, iridescence, fallback for a new perfume, stripping design values to empty, and refusal of injection strings like `red;}body{` and of unknown keys.
- **Live admin test on production, with the owner's OK:**
  1. Saving Signature unchanged stored nothing.
  2. Crimson Sun's sky top set to `#1f3a5f` stored only `{"skyTop":"#1f3a5f"}` and showed on `/collections/signature` at once.
  3. "Use the design" plus Save returned both columns to NULL and restored the design sky (live for about a minute).
  4. An invalid colour was refused with a field error, and nothing was stored.
- **Layout:** the Gemstone and Noir panels have no horizontal scroll at 390 px.
- **Checks:** `tsc`, `eslint` and `npm run build` (277 pages) pass.
- **Not tested live on production** (to keep the live look unchanged): hiding a house, moving a house or perfume, the atmosphere colour and the door bottles. The logic test covers these.
