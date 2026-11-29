# Home page styles — Classic and Gallery

Implementation prompts of record: `prompts/home-page-style-switch.md` (the
switch) and `prompts/home-page-gallery-style.md` (Gallery, 2026-11-29, which
replaced the framed Editorial layout in the same slot).

**Stored name vs. shown name.** The second style is stored as `EDITORIAL`
(the 0082 check constraint, `/home-preview/editorial`) and shown everywhere in
the admin as **Gallery**. No migration renamed it.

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
- `src/components/home/gallery/GalleryHome.tsx` — the Gallery design: one
  full-screen photograph per section (`GalleryPanel`), slid over one another
  by `SlideStack` (wheel / swipe / keys, reduced-motion off), with the header
  pinned (`<NavGround pinned>`). House backdrops for the sections that show no
  product: `gallery/backdrops.ts` (`public/home/gallery/`). Product sections
  use the house's stored photos (hero slide, collection banner, best seller,
  New Arrival image). Each image section's "Backdrop photo" in the admin
  (`settings.copy.imageUrl`) overrides its photo.
- Image prompts for new backdrops, with the real product attached:
  `src/docs/home-gallery-image-prompts.md`.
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

`/home-preview/classic` and `/home-preview/editorial` (Gallery) (and `/ar/…`) render the
real page in that style for a signed-in admin (`getAdminActor()`); everyone
else gets a 404. Dynamic and `noindex`; `/` itself never reads the session.
