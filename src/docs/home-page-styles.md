# Home page styles — Classic and Editorial

Implementation prompt of record: `prompts/home-page-style-switch.md`.

## The switch

`"BoutiqueSetting"."homeStyle"` is `CLASSIC` (default) or `EDITORIAL`
(migration `0082_home_style_and_section_copy.sql`). It is read by
`getHomeStyle()` in `src/services/settings.ts` with its own one-column select,
so a missing column or an unreachable database means Classic.
The desk changes it in **Content → Home page, step 1** (`setHomeStyle`), which
re-renders `/` and `/ar` through `revalidateHome()`.

## One loader, two layouts

- `src/components/home/home-data.ts` — `loadHomeData(locale)`: every query, in
  the stored section order, skipping hidden sections. Both styles use it.
- `src/components/home/classic/ClassicHome.tsx` — the launch design, moved
  verbatim from `app/[locale]/page.tsx`.
- `src/components/home/editorial/EditorialHome.tsx` — the Editorial design.
- `src/components/home/HomePage.tsx` picks one.

A new section must be added to **both** band maps.

## Editable wording

Each section's wording lives in `"LandingSection".settings.copy` (EN + `_ar`),
parsed by `toSectionCopy()` field by field. `resolveCopy()` returns the typed
text for the page's language, else the dictionary default — so an empty field
is the house wording. Which fields a section offers: `SECTION_COPY_FIELDS` in
`src/lib/landing-sections.ts`. Saved by `updateSectionCopy`, which rewrites only
`settings.copy`. New Arrival keeps its English overrides in its own settings;
its copy holds only the Arabic twins.

The first screen's "Text only" is `settings.showMedia = false` on the hero row:
the images and film stay stored.

## Preview

`/home-preview/classic` and `/home-preview/editorial` (and `/ar/…`) render the
real page in that style for a signed-in admin (`getAdminActor()`); everyone
else gets a 404. Dynamic and `noindex`; `/` itself never reads the session.
