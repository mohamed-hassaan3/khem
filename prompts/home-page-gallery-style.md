# Home page — the Gallery style (replaces Editorial)

Status: **approved 2026-11-29, implemented** — see "Outcome" at the end.

Mock (interactive, real scroll behaviour): https://claude.ai/artifact/NhcxKAFYj5iMFM3Mtx1Srj
The mock is the visual source of truth for layout, scrims, type and motion.
Its 8 backdrops are 1K Seedream 5.5 drafts (Higgsfield, 2026-11-29; the free
plan cannot run GPT Image). Before launch, regenerate them at 2K with the same
prompts, upload them to Cloudinary under `khem/home/gallery/`, and list them in
`backdrops.ts`. Image prompts for every section (house style, product
reference, crop rules): `src/docs/home-gallery-image-prompts.md`.

## Goal

Replace the Editorial home layout with a new design, **Gallery**, that looks
nothing like Classic:

- every section is **one full-screen photograph** with its copy laid over it;
- one gesture moves one section — the next slides up *over* the current one
  (the slide-over scroll of xerjoff.com, with our content and our own
  composition, not theirs);
- the header **stays put** — no hide-on-scroll / reappear on this page;
- each section has one clear job and **one primary link** to the page that owns
  that content (Collections, New Arrival, Ingredients, Heritage, …);
- bright, modern, shiny imagery — warm sandstone, gold, jewel-tone glass;
- smooth on a mid-range phone: no scroll-linked JS per frame, only
  `transform`/`opacity` animate, one image decoded ahead at a time.

Classic stays exactly as it is. The style switch stays Classic vs. the new one.

## Skills read

- `AGENTS.md` (§2–3 design language, §8.0 two home styles, §8 revalidation note).
- `node_modules/next/dist/docs/` — `next/image` (`sizes`, `priority` /
  `fetchPriority`, `preload`), server/client boundaries.
- No Clerk / Supabase / AI SDK work is involved (no auth change, no migration).

## Existing code inspected

- `src/components/home/HomePage.tsx` — picks Classic or Editorial.
- `src/components/home/home-data.ts` — `loadHomeData()`; shared, unchanged.
- `src/components/home/editorial/EditorialHome.tsx` (757 lines) — the layout
  being replaced; its band map, `NavGround`, the hidden-hero `sr-only` h1.
- `src/components/home/editorial/EditorialStack.tsx` — the slide-over engine:
  sticky panels, one-gesture-one-section on wheel/touch/keys, momentum
  swallowing, reduced-motion off-switch, exemptions for forms/dialogs/rails.
  **Reused as-is** (it already does what Xerjoff does); only the panel shadow
  and min-height rules change.
- `src/components/home/editorial/HeroFrameSlides.tsx` — Editorial-only; deleted.
- `src/components/Nav.tsx` + `src/hooks/use-header-visibility.ts` — the header
  hides on scroll-down; `useHeaderVisibility(forceVisible)` already has a
  "pinned open" input.
- `src/providers/nav-ground-provider.tsx` / `src/components/NavGround.tsx` —
  how a page tells the header what it sits on (`ivory`…`obsidian`).
- `src/lib/landing-sections.ts` — `HOME_STYLES`, `HOME_STYLE_LABELS`,
  `SECTION_COPY_FIELDS`, `SectionCopy.imageUrl` (already in the storage shape,
  shown in the admin for Story only).
- `supabase/sql/0082_home_style_and_section_copy.sql` — check constraint
  `homeStyle in ('CLASSIC','EDITORIAL')`.
- `src/components/admin/home/SectionCopyFields.tsx` — the image URL field
  ("Cloudinary or Unsplash only").

## Decisions

1. **Keep the stored value `EDITORIAL`; rename only the label to "Gallery".**
   No migration, no constraint change, the live setting keeps working, the
   preview URL stays `/home-preview/editorial`. (Renaming the enum would cost a
   migration for a word nobody outside the admin sees.)
2. **Backdrop photo per section = `settings.copy.imageUrl`**, which already
   exists and is already validated (Cloudinary/Unsplash only). The admin offers
   it on every image section, not just Story. Empty → the house default image
   shipped with the style. Classic does not read it for any section except
   Story (where it already did) — Classic is unaffected.
3. **Product sections never use generated images** (decided 2026-11-29). The
   generated hero / collections / best-sellers / new-arrival backdrops in the
   mock are layout stand-ins only. In the app those four panels draw real,
   stored photos, in this order:
   - hero → the hero slides already set in Content → Home page, step 2
     (`data.hero.slides`, or the film's poster);
   - collections → the first featured collection's banner image;
   - best sellers → the first best seller's non-primary product image (the
     cards themselves are the real products);
   - new arrival → the New Arrival section's own image, else the featured
     product's image (`newArrival.imageUrl ?? featuredImage`).
   A "Backdrop photo" set by the desk overrides any of these.
   Only Heritage, Craft, Ingredients and Journal (no product shown) ship
   generated house defaults; Testimonials and Newsletter reuse those.
4. **House default images** (the four non-product sections only) live in Cloudinary (`khem/home/gallery/*`) and are
   listed in one constant, `GALLERY_DEFAULT_BACKDROPS`, in
   `src/components/home/gallery/backdrops.ts`. The 8 drafts generated for the
   mock are 1K placeholders; finals are regenerated at 2K before launch.
4. **Header pinned on this page only.** `NavGround` gains an optional
   `pinned` flag; `Nav` passes `forceVisible || pinned` to
   `useHeaderVisibility`. Every other page behaves as today. The header sits on
   the `obsidian` ground (ivory links over a dark translucent wash) so it reads
   over any photograph.
5. **The slide-over engine is reused**, not rewritten. It is already
   proven on the live code path (Part D/E) and handles momentum, keys, touch,
   rails and reduced motion.
6. **Sections that are lists** (Best Sellers, Collections, Journal) keep their
   items but show at most 3–4 compact cards over the photo, on a glass strip at
   the foot of the screen — the photo stays the subject.
7. Testimonials and Newsletter reuse a backdrop (no extra image).

## Section map

| # | Key | Backdrop (default image) | Copy over the photo | Primary link |
|---|-----|--------------------------|---------------------|--------------|
| 1 | hero | crystal bottle in a sunlit sandstone atrium | eyebrow, "Essence of Heritage" h1, strip | **Discover the collections** → `/collections`; secondary: New Arrival → `/new-arrival` |
| 2 | collections | five jewel-tone bottles on marble plinths | eyebrow, heading, intro + up to 4 collection chips (name, Roman ordinal) | **All collections** → `/collections`; each chip → `/collections/<slug>` |
| 3 | essences | gold bottles on champagne silk | eyebrow, heading + 3 product cards on a glass strip (image, name, price) | **Shop best sellers** → `/collections`; each card → `/perfume/<slug>` |
| 4 | featured | turquoise bottle over a still pool | eyebrow, title, description | **ctaLabel** → `/new-arrival` |
| 5 | story | carved sandstone corridor, gold vessel | eyebrow, heading, body1 | **ctaLabel** → `/heritage` |
| 6 | craft | gold leaf on blown glass | eyebrow, heading, intro, 3 pillar titles | **Our craft** → `/craftsmanship` |
| 7 | ingredients | lotus, jasmine, resins, oud, saffron | eyebrow, heading + 5 ingredient names as links | **Explore ingredients** → `/ingredients`; each → `/ingredients?ingredient=<slug>` |
| 8 | journal | reading corner, journal + bottle | eyebrow, heading + latest 2 article titles | **Read the journal** → `/journal`; each → `/journal/<slug>` |
| 9 | testimonials | backdrop 1, darkened | one quote at a time (existing carousel) | — |
| 10 | newsletter | backdrop 7, darkened | eyebrow, heading, intro, form | form; secondary **Find a boutique** → `/stockists` |

Order, visibility and wording still come from the Home page desk. A hidden
section is skipped; an empty list section hides itself (as today).

## Visual interpretation

- **Frame:** each panel is `100svh`, image `fill` + `object-cover`, focal point
  set per image (`object-position`) so the bottle never sits under the copy.
- **Scrim:** one gradient per panel, from the copy side (e.g.
  `linear-gradient(90deg, rgb(13 13 13/.62) 0%, rgb(13 13 13/.15) 55%, transparent)`),
  enough for 4.5:1 on body copy; photos otherwise stay bright and saturated.
- **Copy block:** max-width 520px, `padding-inline: clamp(24px,6vw,96px)`,
  bottom-left on desktop, bottom on mobile with 24px gutters and
  `padding-bottom: max(40px, env(safe-area-inset-bottom))`.
- **Type:** eyebrow Cinzel 11px / 0.34em / champagne; heading Cinzel
  `clamp(36px, 5vw, 72px)` / 1.05 / ivory; lede Inter 16px / 1.7 / ivory 85%;
  CTA Cinzel 11px / 0.22em uppercase, 1px gold border, `min-h-12`, hover fills
  gold with ink text.
- **Glass strip** (list sections): `bg-[rgb(13_13_13/.35)] backdrop-blur-md`,
  1px `border-white/10`, cards 4:5, no blur on mobile (solid 70% fill — blur is
  the most expensive thing on a phone GPU).
- **Index rail:** right edge, `01 / 10` counter + thin progress line; on
  mobile only the counter. Clicking a tick jumps to that section.
- **Motion:** the slide-over (1000 ms ease-out quartic, from EditorialStack);
  inside the arriving panel the copy fades up 16px over 700 ms on
  `cubic-bezier(0.16,1,0.3,1)`, triggered once when the panel lands; the
  image scales from 1.06 to 1 over 1600 ms on the same curve. Zero spring,
  zero bounce. Reduced motion: plain scrolling page, no scale, no fade.
- **Colours:** photos carry the colour; UI stays ivory `#f7f5f0`, champagne
  `#e6d6a8`, gold `#b08d57`, ink scrims. No new tokens.

## Performance requirements ("smooth, not heavy")

- Only panel 1's image is `priority` (`fetchPriority="high"`); every other
  image is lazy with `sizes="100vw"` and AVIF/WebP via `next/image`.
- Panels further than one screen away get `content-visibility: auto` and
  `contain-intrinsic-size: 100svh`.
- Animations use `transform` and `opacity` only; `will-change: transform` is set
  only on the panel that is travelling and removed on landing.
- The copy reveal uses one `IntersectionObserver`, not per-frame scroll reads.
- No video in this style (the hero film stays Classic's; Gallery's hero is a
  still). If the desk set the hero to film, Gallery shows the film poster.
- No new client library. Client JS added on top of EditorialStack: the reveal
  observer and the index rail (< 3 kB).
- Budget: LCP < 2.0 s on throttled 4G (Lighthouse mobile), CLS 0, INP < 200 ms,
  the slide at 60 fps in the Chrome performance panel on a 4× CPU throttle.

## Files likely to change

- `src/components/home/gallery/GalleryHome.tsx` — **new**, the layout.
- `src/components/home/gallery/GalleryPanel.tsx` — **new**, photo + scrim +
  copy slot (server component).
- `src/components/home/gallery/GalleryReveal.tsx` — **new**, client; the
  landing fade and the index rail.
- `src/components/home/gallery/backdrops.ts` — **new**, default images + focal
  points per section.
- `src/components/home/editorial/EditorialStack.tsx` → moved to
  `gallery/SlideStack.tsx`; panel shadow becomes a dark edge, no ivory seam.
- `src/components/home/editorial/EditorialHome.tsx`, `HeroFrameSlides.tsx` —
  **deleted**.
- `src/components/home/HomePage.tsx` — `EDITORIAL` → `GalleryHome`.
- `src/lib/landing-sections.ts` — label "Gallery"; `imageUrl` offered on the
  image sections.
- `src/components/admin/home/SectionCopyFields.tsx`, `HomeStylePicker.tsx` —
  "Backdrop photo" field on every image section; style card text.
- `src/providers/nav-ground-provider.tsx`, `src/components/NavGround.tsx`,
  `src/components/Nav.tsx` — optional `pinned`.
- `src/docs/home-page-styles.md`, `AGENTS.md` §8.0 — Editorial → Gallery;
  both link to `src/docs/home-gallery-image-prompts.md` (permanent, not in
  `prompts/`).
- `next.config.ts` only if the Cloudinary path is not already allowed.

## Security requirements

- No new endpoints, actions or auth paths. Backdrop URLs go through the existing
  `updateSectionCopy` action (already `requireAdmin()` + Zod, Cloudinary/
  Unsplash hosts only).
- Images render through `next/image` with the existing `remotePatterns`.

## Acceptance criteria

1. With style = Gallery, `/` and `/ar` show every enabled section as one
   full-screen photograph, in the desk's order.
2. One wheel flick / swipe / ↓ moves exactly one section, the new panel
   slides over the previous; the footer scrolls normally after the last.
3. The header never hides on `/` in Gallery; it still hides on every other page.
4. Every section's primary link goes to the page in the section map.
5. Clearing a backdrop field falls back to the house default; setting one shows
   the new photo after save (revalidateHome).
6. Classic renders byte-for-byte as today.
7. Reduced motion → ordinary scroll, no transitions.
8. RTL (`/ar`): copy block mirrors to the right, scrim mirrors, arrows flip.
9. Mobile 375×667 and 390×844: copy fully on screen, no horizontal scroll,
   CTA ≥ 48px tall.
10. Lighthouse mobile ≥ 95 performance, CLS 0.

## Checks to run

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Manual test steps

1. `npm run dev`, sign in as the local test admin.
2. Open `/home-preview/editorial` → Gallery renders; compare with
   `/home-preview/classic` (unchanged).
3. Scroll with trackpad, mouse wheel, ↓/↑, Space, and on a phone (or DevTools
   touch emulation): one section per gesture, no double-skip.
4. Confirm the header stays visible all the way down; open `/heritage` and
   confirm it still hides there on scroll-down.
5. Click each section's CTA and check the destination against the section map.
6. Admin → Content → Home page → a section → paste a Cloudinary URL into
   "Backdrop photo", save, reload preview; then clear it and confirm the default
   returns.
7. macOS Settings → Accessibility → Reduce motion → page scrolls normally.
8. `/ar/home-preview/editorial` → mirrored layout.
9. Lighthouse (mobile) on the preview.
10. When happy: Admin → Home page → step 1 → choose Gallery to make it live.

## Outcome (2026-11-29)

Built as specified, with these deliberate differences:

- **House defaults live in `public/home/gallery/`** (static imports in
  `backdrops.ts`), not Cloudinary — no upload step, `next/image` still serves
  AVIF/WebP with intrinsic sizes. Only four ship (heritage, craft, ingredients,
  journal), per decision 3. Swap the files when the 2K finals exist.
- **No separate `GalleryReveal.tsx`.** The rail and the landing signal
  (`data-in`) live in `SlideStack`, which already tracks the panels; the fade
  and settle are CSS in `globals.css` (`.gallery-rise`, `.gallery-photo`).
- **No `content-visibility`** on panels: with sticky slide-over panels it
  risked skipping paint on the panel underneath. Every non-first image is
  lazy, which is where the weight was.
- **New Arrival with no image of its own** shows the first screen's photo
  rather than repeating a house backdrop (the live desk had a text-only New
  Arrival, which landed next to Heritage with the same picture).
- **The rail turns ink over the one bright panel** (Ingredients).
- Backdrop field offered on Collections, Best Sellers, Heritage (existing photo
  field), Craft, Ingredients, Journal, Newsletter. Hero keeps its own slides
  (step 2); New Arrival keeps its own image in its form.

Verified locally (style forced in a scratch edit, reverted): desktop
1440×900 and phone 390×844, EN and AR; one ↓ = exactly one screen; header
never hides (`data-header-hidden` stays unset); footer scrolls normally after
the last panel and the rail fades; no horizontal scroll at 390px.
`tsc`, `lint`, `build` clean. Not checked: real-phone swipe, Lighthouse, the
admin screen signed in.

### Follow-up (2026-11-29): films play

The plan's "no video in Gallery" was reversed at the user's request: with the
first screen set to Video, Gallery now plays the hero film (`HeroFilm`: poster
first, film after `load`, phone/desktop cuts, never under reduced motion or
Data Saver), and a New Arrival set to Film plays it (`InViewVideo`).
`SlideStack` pauses every film except the one on the current panel — a
covered panel is still in the viewport, so it would otherwise keep decoding.
Verified signed in as admin on localhost: hero film plays (desktop w_1920,
phone w_720), New Arrival film starts on arrival and the hero pauses; admin
Home page shows Gallery/Video, and an invalid backdrop URL is refused with
"Use an https:// address from Cloudinary or Unsplash." (nothing saved).
