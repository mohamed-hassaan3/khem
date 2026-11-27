# Home page — a second style ("Editorial"), a style switch, full section CMS, and a clearer admin

## Goal

1. Add a second home page design, **Editorial**, built from the design canvas
   **"KHEM — Landing Page Mock"** (claude.ai design artifact
   `https://claude.ai/artifact/2YN32CHBNhoqPvqMERJkzZ`, artboards `Main.dc.html`
   desktop and `Mobile.dc.html` 390 px). Keep the current home page unchanged as
   **Classic**.
2. One stored setting picks which style visitors see. **Default Classic**, so the
   live site is identical until the house switches.
3. Both styles read **exactly the same content**: section order, show/hide,
   hero, New Arrival, craft pillars, products, collections, ingredients, journal,
   testimonials. Only the presentation differs. Switching never deletes or
   copies anything.
4. **Full CMS**: every section's wording (small label, heading, intro, and the
   story/newsletter body copy and the story image) becomes editable in English and
   Arabic. An empty field falls back to today's dictionary wording, so nothing
   changes until someone types.
5. **Admin preview**: an admin can open the real home page in either style
   before making it live. Only a signed-in admin can see it.
6. Rebuild `/admin/content/landing` to the admin artboards `AdminHome.dc.html`
   (desktop) and `AdminHomeMobile.dc.html` (390 px): three numbered steps, plain
   language, understandable by anyone in future.

## Skills read

- `node_modules/next/dist/docs/` — App Router Server Components, ISR
  (`revalidate`), `notFound()`, `generateMetadata` / `robots`, `next/image`.
- `.agents/skills/supabase` — migration, PostgREST schema reload, service-role
  writes. Migrations go through `npm run db:migrate` (reloads the schema cache).
- `.agents/skills/clerk` — only through the existing `getAdminActor()` /
  `requireAdmin()`; no new Clerk usage.
- No AI SDK work.

## Existing code inspected

- `src/app/[locale]/page.tsx` — the home page. Reads `getLandingSections()`,
  fetches only enabled bands, builds a `bands: Record<LandingSectionKey, ReactNode>`
  map and renders it in stored order. ISR 24 h; freshness from
  `revalidateHome()` in `src/lib/admin/revalidate.ts`. Sets
  `<NavGround ground={heroMedia ? "obsidian" : "ivory"} />`.
- `src/components/home/*` — `Hero`, `CollectionCard`, `CollectionRailCard`,
  `CollectionSlider`, `HomeBandHeader`, `IngredientRail`, `JournalCard`,
  `NewsletterForm`, `TestimonialCarousel`, `InViewVideo`.
- `src/lib/landing-sections.ts` — `LANDING_SECTION_KEYS`, `SECTION_REGISTRY`
  (name/source/ground/isPinned), `SectionSettings`, `resolveNewArrival()`,
  `resolveSectionOrder()`.
- `src/schemas/db/landing.ts` — `settingsSchema` with **`.catch({})`**: one bad
  field empties the whole object. Any new settings must be parsed with their own
  `.catch` so a bad copy field can never wipe New Arrival's media settings.
- `src/schemas/landing.ts` — `toggleSectionSchema`, `moveSectionSchema`,
  `newArrivalSchema`.
- `src/actions/admin/landing.ts` — `toggleSection`, `moveSection`,
  `updateNewArrival`; each: `requireAdmin()` → Zod → service-role write →
  `revalidateHome()`.
- `supabase/sql/0043_landing_sections.sql`, `0044_new_arrival_presentation.sql`
  — `"LandingSection"(key, isEnabled, sortOrder, isPinned, settings jsonb)`.
- `supabase/sql/0037_hero.sql`, `0079_hero_mobile_video.sql` — `"HeroSetting"`
  (enum `HeroMediaType` IMAGES|VIDEO, `slideDurationMs`, video fields,
  `show*`, headline/description/button + `_ar`) and `"HeroSlide"`.
- `src/services/content.ts` `getHero()`, `getLandingSections()`; type `Hero`
  in `src/types/content.ts`.
- `src/services/settings.ts` `getBoutiqueSettings()` with
  `BOUTIQUE_SETTING_COLUMNS` in `src/schemas/db/directory.ts`.
- `src/app/[locale]/admin/content/landing/page.tsx`, `LandingSectionsEditor`,
  `HeroForm` (578 lines), `NewArrivalForm`, `ContentRowsEditor`.
- `src/lib/admin/auth.ts` `getAdminActor()` / `requireAdmin()`;
  `src/app/prelaunch/page.tsx` (admin-only private preview pattern).
- `src/lib/i18n/dictionaries/{en,ar}.ts` `home.*` keys.
- `src/app/globals.css` — tokens and ground classes (`ivory #f7f5f0`,
  `stone #efebe4`, `sand #e8e1d5`, `ink #242321`, `ink-muted #625f58`,
  `ink-subtle #8b867d`, `gold #b08d57`, `gold-deep #8a6a3f`,
  `border-light #d8d3ca`): the exact hexes the mocks use.

## Decisions and assumptions

1. **Where the style is stored**: a new column
   `"BoutiqueSetting"."homeStyle" text not null default 'CLASSIC'
   check ("homeStyle" in ('CLASSIC','EDITORIAL'))`. It is read by a new
   `getHomeStyle()` that selects **only** that column and falls back to
   `"CLASSIC"` on any error. It is deliberately **not** added to
   `BOUTIQUE_SETTING_COLUMNS`: if the migration were missing, that shared select
   would break contact, stockists and the featured product.
2. **Where the editable wording is stored**: inside each section's existing
   `"LandingSection".settings` jsonb, under one new key `copy`. No new table.
   Shape (all optional strings, trimmed, empty = use the default):

   | Section | `copy` fields (each with an `_ar` twin) |
   | --- | --- |
   | every section except hero | `eyebrow`, `heading`, `intro` |
   | `hero` | `eyebrow` (the small label above the headline) and `strip` (the line of brand words under the hero), both used by Editorial only |
   | `story` | + `body1`, `body2`, `ctaLabel`, `imageUrl` (https), `imageAlt` |
   | `newsletter` | (eyebrow / heading / intro = today's eyebrow / heading / lede) |
   | `featured` | + `eyebrow_ar`, `title_ar`, `description_ar`, `ctaLabel_ar` (Arabic twins of the existing English overrides, which stay where they are) |

   Hero headline, description and button stay in `"HeroSetting"`, which already
   has `_ar` columns. Craft pillars stay rows in their own table.
   Parsed by a separate `copySchema … .catch({})` merged in
   `src/schemas/db/landing.ts`, so a bad copy value drops **only** the copy.
3. **Defaults** come from today's dictionaries. A small resolver
   `resolveSectionCopy(section, locale, defaults)` returns the stored text for
   the locale (Arabic falls back to the dictionary's Arabic, **not** to the
   English override), else the default. Both styles use it, so Classic gains
   editable wording too, with no visual change while fields are empty.
4. **"Text only" hero**: a new column
   `"HeroSetting"."showMedia" boolean not null default true`. Text only sets it
   to `false` and keeps the images and video stored, so switching back restores
   them. `getHero()` treats `showMedia = false` like "no media". The enum
   `HeroMediaType` is **not** altered (adding an enum value cannot run inside the
   migration transaction).
5. **Editorial hero**:
   - Images or Video: copy on the left, media in a 4:5 portrait frame on the
     right. Several images cross-fade at the stored `slideDurationMs`; video
     uses `InViewVideo` with the poster.
   - Text only, or nothing configured: a single centred text column with the
     same type and spacing, and no frame.
   - Classic keeps its current behaviour exactly.
6. **Nav ground**: Editorial always opens on ivory, so
   `<NavGround ground="ivory" />`. Classic keeps its current rule.
7. **Preview** route: `src/app/[locale]/home-preview/[style]/page.tsx`
   - `style` is `classic` or `editorial`; anything else → `notFound()`.
   - `export const dynamic = "force-dynamic"`, metadata
     `robots: { index: false, follow: false }`.
   - The first statement checks `getAdminActor()` → `notFound()` for anyone
     else, the same 404 as an unknown URL. This is the same pattern as the
     pre-launch preview, so there is no token and no cookie of our own.
   - It renders the shared home composition with the forced style plus a thin
     fixed gold-bordered bar: "Preview · Editorial — visitors see Classic.
     [Back to Desk]".
   - The public `/` stays ISR and never reads auth.
   - The proxy's pre-launch lists do not include `/home-preview`, so with
     `KHEM_PRELAUNCH=true` it stays reachable for admins. Verify this.
8. **Shared composition**: move the body of `src/app/[locale]/page.tsx` into a
   server component `src/components/home/HomePage.tsx`
   (`{ locale, style, preview? }`). The data fetching stays exactly as today:
   only enabled bands cost a query. Two presentational maps:
   - `src/components/home/classic/bands.tsx`: today's JSX moved verbatim, with
     copy read via the resolver.
   - `src/components/home/editorial/*`: new components for the Editorial bands.

   `page.tsx` becomes: read the locale, then `getHomeStyle()`, then
   `<HomePage …/>`.
9. **Editorial content mapping** (mock → data):
   - Collections: the first 4 featured collections, with ordinals I–IV, plus the
     scent chips.
   - Best Sellers: the first 4 `getFeaturedProducts()` items as a 4-up grid
     using `ProductCard`, restyled if needed **without** changing price or sale
     logic.
   - Story: the copy image, else today's photograph.
   - New Arrival: the light split from the mock (photo right; label, name,
     subtitle, top/heart/base notes, CTA, price). It uses the same
     `resolveNewArrival()`; FILM plays in the frame.
   - Craft: the 4 pillars as the hairline grid.
   - Ingredients: the first 5 on desktop and a swipe rail on phone.
   - Journal: the newest 3 as text cards (category, month, title, excerpt).
   - Testimonials: one large quote with dot controls (the existing carousel
     logic, restyled).
   - Newsletter: the emblem, copy and the existing `NewsletterForm`.

   The strip of brand words under the hero comes from the hero `copy.strip` field
   (EN/AR, one line, `·`-separated). If it is empty, the strip is hidden. The
   mock's words become its placeholder text, **not** stored data.
10. **Admin page**: one route, `/admin/content/landing` (title "Home page"),
    rebuilt as three steps. The other sections' item editors stay where they
    are; rows link to them.
11. **Nothing touches pricing, payments, checkout, auth rules or product data.**
    `ProductCard` price rendering is reused, not re-implemented.

## Files likely to change

- New: `supabase/sql/0082_home_style_and_section_copy.sql`. It:
  - adds `homeStyle` to `"BoutiqueSetting"`;
  - adds `showMedia` to `"HeroSetting"`;
  - adds a `"LandingSection"` check that `settings->'copy'`, when present, is a
    jsonb object;
  - ends with `notify pgrst, 'reload schema';` (also done by `db:migrate`).
- `src/lib/landing-sections.ts`: the `SectionCopy` type, `resolveSectionCopy()`,
  and `SECTION_REGISTRY` with plain-language `name` and `source` text plus an
  optional `sourceHref` for the admin links.
- `src/schemas/db/landing.ts` (copy parse), `src/schemas/landing.ts`
  (`sectionCopySchema`, `homeStyleSchema`, the `showMedia` part of the hero
  input).
- `src/services/settings.ts` (`getHomeStyle()`), `src/services/content.ts`
  (`getHero()` honours `showMedia`), and the `Hero` / admin hero types.
- `src/actions/admin/landing.ts`: new actions, each starting with
  `requireAdmin()` and calling `revalidateHome()`:
  - `setHomeStyle`
  - `updateSectionCopy` (one section's `copy`, merged into `settings` with
    `jsonb ||` semantics in code, never overwriting `mediaType` and the other
    keys)
- The hero action (`src/actions/admin/content.ts` or wherever `HeroForm`
  submits) accepts `showMedia`.
- `src/app/[locale]/page.tsx`, new `src/components/home/HomePage.tsx`,
  `src/components/home/classic/*`, `src/components/home/editorial/*`.
- New `src/app/[locale]/home-preview/[style]/page.tsx`.
- `src/app/[locale]/admin/content/landing/page.tsx`, rebuilt.
- New admin components:
  - `HomeStylePicker`
  - `HomeHeroStep` (wraps / slims `HeroForm` into the mock's layout)
  - `HomeSectionsList` (replaces `LandingSectionsEditor`'s list: arrows, a
    switch, Edit that expands inline)
  - `SectionCopyFields` (EN/AR side by side; defaults as placeholders)
  - `HomeSummaryAside`
- `NewArrivalForm`: gains the Arabic override fields and opens inside its row.
- `globals.css`: only if a shared Editorial utility class is needed. Prefer
  Tailwind classes and existing tokens.
- `src/lib/i18n/dictionaries/{en,ar}.ts`: preview bar strings and any new
  Editorial defaults (hero eyebrow "Maison de Parfum · Cairo" / Arabic; craft
  intro already exists).
- `supabase/seed/*`: mirror the new columns' defaults if the seed writes those
  rows.
- Docs: a short "Home page styles" section in `src/docs/` (new
  `home-page-styles.md`) and an AGENTS.md §8 note that `/` has two styles
  chosen by `BoutiqueSetting.homeStyle`.

## Implementation requirements

### Part A: data, switch, preview (no visible change)

1. Write the migration. **Do not run it against the live DB without the
   user's explicit OK** (the `.env.local` database is production). Code must
   degrade if it has not run: `getHomeStyle()` → `CLASSIC`, a missing
   `showMedia` → `true`, missing `copy` → `{}`.
2. Add the copy schema, the resolver, `getHomeStyle()` and the actions with Zod:
   - text max 60 for a label, 140 for a heading, 600 for intro and body;
   - the story `imageUrl` must be an https URL from an allowed image host
     (`res.cloudinary.com` or `images.unsplash.com`, matching
     `next.config.ts`);
   - `ctaHref` stays out of copy, since links remain code-owned.
3. Extract `HomePage` and the Classic band map. **Classic must render
   byte-for-byte the same markup as today when copy is empty.** Diff the HTML
   of `/` and `/ar` before and after.
4. Add the preview route and its bar.

### Part B: the Editorial storefront

5. Build the Editorial bands to the mock:
   - **Container**: max-width 1280 px, side padding `clamp(20px,5vw,72px)`.
   - **Section rhythm**: vertical padding `clamp(96px,11vw,168px)`. Ivory and
     sand alternate in the mock's order, and follow the stored order (the ground
     belongs to the section, as the registry already says).
   - **Labels**: Cinzel 11 px, tracking 0.34em, uppercase, `gold-deep`.
   - **Headings**: Cinzel 400, `clamp(32px,3.8vw,54px)`; centred section
     headings use `clamp(34px,4.2vw,60px)`. Body text is 16 px with line-height
     1.8–1.9 in `ink-muted`.
   - **Hero**: grid `5fr / 6fr`, gap `clamp(48px,7vw,112px)`; H1
     `clamp(44px,6.4vw,96px)`, uppercase, the second line in `gold-deep`; a
     96 px gold rule; primary button plus an underlined text link.
   - **Cards**: 4:5 images, a 1.4 s scale(1.04) zoom on hover with
     `cubic-bezier(0.16,1,0.3,1)`; no spring and no bounce.
   - **Motion**: reuse `Reveal` / `revealStagger`, and respect
     `prefers-reduced-motion`.
   - **Phone (390)**: follow `Mobile.dc.html`:
     - the image comes first in the hero;
     - collections and ingredients are swipe rails;
     - Best Sellers is a 2-up grid;
     - Craft is a numbered list;
     - section padding is 72 px;
     - buttons are full width, at least 44 px tall.
   - **RTL**: mirror the splits and rails, keep the Latin wordmark and product
     names as LTR islands (`ltrIsland`), and use `readingArrow` for arrows.
   - **Images**: `next/image` with correct `sizes`. Only the hero image gets
     `priority`.
   - **Empty states**: every band hides when it has no items, as today.
6. `NavGround`: ivory for Editorial.

### Part C: the admin

7. Rebuild `/admin/content/landing` to `AdminHome.dc.html`:
   - **Header**: "Home page" with the one-line explanation and an "Open home
     page ↗" link.
   - **Step 1, Page style**:
     - two radio cards with small drawn thumbnails;
     - a "Live now" badge on the current style and a "Selected, not saved"
       badge when a different one is picked;
     - a **Preview ↗** link on each card to `/home-preview/<style>`;
     - a confirm bar: "Visitors will see X as soon as you save." with
       [Cancel] and [Make X live];
     - a toast on success.
   - **Step 2, First screen**:
     - a segmented control: Text only | Images | Video;
     - image thumbnails (the existing upload and reorder logic from
       `HeroForm`), and the video fields when Video is chosen;
     - the hero `copy.eyebrow`, headline and button fields with their Arabic
       twins side by side, and the description;
     - slide duration, content position, and the brand-word strip;
     - one "Save first screen" button.
     - Keep every existing `HeroForm` validation rule.
   - **Step 3, Sections**: an ordered list. Each row has:
     - a number, up/down arrows (the hero is locked with a padlock, "Always
       first");
     - the name, and a plain "from <linked page>" line;
     - a show/hide **switch** (`role="switch"`) and an **Edit** button.
     - **Edit** expands inline: `SectionCopyFields`, plus that section's own
       editor (New Arrival form, Craft pillars rows, the Story image and body,
       Newsletter text).
     - Only one row is open at a time. Hidden rows are dimmed with a "Hidden"
       pill.
   - **Right rail** (≥1180 px, sticky):
     - "Live now": style, first screen ("2 images" / "Video" / "Text only"),
       "9 of 10 shown";
     - a page outline with hidden sections struck through and the open row
       outlined;
     - "Good to know" text.
   - **Phone**: follow `AdminHomeMobile.dc.html`:
     - status pills at the top;
     - steps stacked;
     - style cards as compact radio rows with Preview;
     - section rows that are tap-to-open, with Move up / Move down buttons
       inside.
8. Plain-language copy throughout: no "code-owned", no "costs no query", no
   jargon. Every control has a visible label or an `aria-label`. All controls are
   reachable by keyboard and have a focus ring.
9. Rename the registry names shown to admins: "First screen", "Collections",
   "Best Sellers", "Our Heritage", "The Craft", "New Arrival", "Ingredients",
   "Journal", "Testimonials", "Newsletter".

## Security requirements

- Every new or changed action in `src/actions/admin/` calls `requireAdmin()` as
  its first statement, validates with Zod, and writes with the service role.
- Preview route: `getAdminActor()` first; non-admins get `notFound()`. Mark it
  `noindex`, keep it out of the sitemap, and give it no query-string override on
  `/`.
- Stored copy is rendered as text only (no `dangerouslySetInnerHTML`). The story
  image URL is https-only and from an allowlisted host.
- No new env vars, no change to `ADMIN_EMAILS`, the CSP, Clerk providers or the
  proxy matchers.

## Acceptance criteria

- With the migration applied and nothing changed, `/` and `/ar` are visually
  and structurally the same as before (Classic).
- In admin, choosing Editorial and pressing "Make Editorial live" makes `/` and
  `/ar` render Editorial straight away (on-demand revalidation). Switching back
  restores Classic. No content is lost either way.
- `/home-preview/editorial` and `/home-preview/classic` render for a signed-in
  admin, and return 404 for signed-out visitors and customers.
- Editing a section's label, heading or intro (EN and AR) shows on both styles.
  Clearing it restores the default.
- Text only hides hero media in both styles. Choosing Images again brings the
  old images back.
- Hide, show and reorder behave exactly as before in both styles.
- Editorial matches the mock at 1440, 1024, 768 and 390 px, in EN and AR (RTL
  mirrored). There is no horizontal scroll and no layout shift.
- The admin page matches the admin mock at desktop and 390 px. A person new to
  the Desk can say what each step does without help.
- `tsc` and ESLint are clean; there is no `any`.

## Checks to run

```bash
npx tsc --noEmit
npm run lint
npm run build
```

- Run the build under `next start` (port 3100): `/` stays static/ISR in the
  build output, and `/home-preview/[style]` is dynamic.
- Diff the Classic HTML before and after Part A (empty copy).
- Use the agent browser, signed in as the `.env.local` test admin, at 1440 and
  390 in EN and AR: both styles, the preview, every admin step.

## Manual test steps (after implementation)

1. Run the migration only after you approve it:
   `KHEM_MIGRATE_CONFIRM=<host> npm run db:migrate`, and look for "PostgREST
   schema cache reload signalled".
2. Run `npm run dev` and open `/`. You should see the same home page as today.
3. Sign in as admin and open **Content → Home page**.
4. Step 1: click **Preview ↗** on Editorial. The new design opens with the
   preview bar. Open the same URL in a private window: you get a 404.
5. Back in Step 1, select Editorial and click **Make Editorial live**, then
   reload `/` and `/ar`.
6. Step 3: open **Best Sellers → Edit**, change the heading (EN + AR), save, and
   check both languages. Clear it and save: the default returns.
7. Step 2: switch to **Text only** and save. The hero is text only. Switch back to
   **Images** and save: your images return.
8. Hide Testimonials and move Journal up. Check the page and the outline on the
   right.
9. Switch back to **Classic** and confirm the old page is back with the same
   content.
10. Repeat 4–8 on a phone width (390 px).

## Delivery

Build in Parts A → B → C. After each part: self-test, then commit locally with a
clear message. **Do not push** until the user says OK.

---

## Outcome (2026-11-27)

Built in four local commits on `feat/checkout-saved-address-and-countries`
(not pushed):

| Commit | Part |
| --- | --- |
| Part A | Style switch groundwork, section copy model, `loadHomeData()` + `ClassicHome`, admin actions, `/home-preview/[style]` |
| Part B | The Editorial storefront |
| Part C | The three-step admin Home page |
| Part D | The Editorial section-by-section "slide-over" scroll (added mid-build at the user's request) |

**Deviations from the plan, and why**

- *"Text only"* is `settings.showMedia` on the hero's `LandingSection` row, not
  a `"HeroSetting"` column: no extra select on the home page (a missing column
  would have taken the whole hero down), and no `HeroSetting` migration.
  Migration 0082 therefore only adds `BoutiqueSetting.homeStyle` and a
  `copy`-is-an-object check.
- The Editorial New Arrival shows no price: prices go through the client
  currency provider and the brief says not to touch pricing.
- The Editorial journal uses text cards, as in the mock, though articles
  have covers.
- Admin-only chrome (preview bar) is English, like the rest of the Desk.

**Slide-over scroll (Part D).** Reference: xerjoff.com, which pins
full-screen sections and slides the next one up over the current one in
about 0.5 s (inspected 2026-11-27).
`src/components/home/editorial/EditorialStack.tsx`:
- Sticky panels at least one screen tall; a panel taller than the screen
  pins by its bottom edge.
- One wheel flick, vertical swipe, or ↓ / ↑ / Page / Space key travels to
  the next stop (1 s ease-out, no spring). Trackpad momentum is ignored, and
  very tall panels get a stop per screen.
- Horizontal rails, form fields, dialogs, menus, Tab focus and the footer
  keep native scrolling.
- Off for `prefers-reduced-motion` and before hydration. Classic is
  untouched.

**Verified**
- `tsc` and `npm run lint` are clean, and `npm run build` passes: `/` and
  `/ar` are still SSG/ISR (●), `/home-preview/[style]` is dynamic (ƒ).
- Classic HTML for `/` and `/ar` was diffed before and after Part A: the
  only differences are text-node splits, with identical rendered text.
- Editorial was checked in the browser at 1440 and 390 px, in EN and AR (by
  forcing the style locally; reverted). There is no horizontal overflow.
- Wheel travel down to the footer, back up, and the keyboard were all
  checked in the browser.
- The preview returns the generic 404 to signed-out visitors, with no
  revealing title.

**Not verified here**
- The admin screen signed in. Minting a local sign-in ticket was blocked by
  the session's permission rules, so the user checks steps 1–3.
- Real touch swipes on a phone.
- Migration 0082 has **not** been run (the `.env.local` DB is production).
  Until it is, the style stays Classic and "Make Editorial live" explains
  that the database needs its update. Wording, Text only and preview work
  without it.

---

## Part E — one section per screen (approved 2026-11-27)

The slide-over scroll showed that Editorial sections ran taller than the
screen, so a gesture sometimes stopped inside a section. The user approved the
canvas artboards `Screens.dc.html` (1440×900) and `ScreensMobile.dc.html`
(390×844): every section exactly one screen tall.

Requirements:
- **Panels.** The first panel is `100svh − header`; every other panel is at
  least `100svh`, with its content centred.
- **Padding.** Top padding clears the header; bottom padding is small.
- **Media heights follow the viewport,** not the width:
  - hero frame, Heritage photo and New Arrival photo: `100svh` minus their
    surroundings;
  - collection and ingredient cards: the height left after the heading;
  - Best Sellers: the grid narrows on short screens so the ProductCards fit.
- **Content trimmed to fit:**
  - The first screen holds the headline, the frame and the brand-words strip.
  - Heritage keeps one paragraph.
  - New Arrival shows name, subtitle, notes and button; its paragraph only
    appears when there are no notes.
  - On phones: no Craft intro, Collections and Ingredients as swipe rails,
    Best Sellers 2×2, Journal = one story plus one title.
- **Scroll.** No stops inside a panel at normal sizes. The tall-panel extra
  stops stay only as a fallback for very short windows.
- **Untouched:** Classic, the data, the CMS fields and the admin.

Checks:
- `tsc`, lint and build pass.
- Every panel height equals the viewport at 1440×900, 1280×720 and 390×844.
- One wheel step = one panel.

### Part E outcome

Every Editorial panel was measured in the browser (heights in px; the first
is the screen minus the header). No size has horizontal overflow.

| Window | First panel | Others |
| --- | --- | --- |
| 1440×900 | 782 | all 900 |
| 1280×720 | 602 | all 720 |
| 1536×864 | 746 | all 864 |
| 1920×1080 | 962 | all 1080 |
| 390×844 | 754 | all 844 |
| 375×667 | 612 | all 667 |
| 768×1024 | 930 | 1024, except Craft at 1031 (+7 px of padding, inside the stop allowance) |

- One wheel step = one panel.
- Short-screen rules use `max-height` media queries:
  - The section intro hides below 760 px tall.
  - On phones below 700 px tall, the Heritage photo shrinks, its text clamps,
    and the Craft pillar descriptions hide.
- At tablet width, Ingredients shows three items.
- Fixed: the rails collapsed to content width inside a full-screen flex
  panel (`md:w-full`).
- Heritage's second paragraph is no longer printed by Editorial; Classic
  still shows it.

## Part F — user feedback after preview (2026-11-27)

- **Best Sellers** cards are full width again, as in the mock: four across on
  desktop, 2×2 on phones. The photographs take their height from the screen
  and crop to fill, instead of the grid narrowing on short screens.
  `ProductCard` gained an optional `imageFrameClassName`; every other caller
  is unchanged.
- **Hero and New Arrival** frames have softly rounded corners: 18 px on
  phones, 28 px on desktop.
- **Hero slide controls** at the foot of the frame, for two or more images:
  the Classic hero's pause toggle plus hairline segments, the active one
  filling in gold over the slide duration. Each segment is a button to its
  slide, and the labels are the existing `home.hero.slide/pause/play`.
- Re-measured: still exactly one screen per panel at 1440×900, 1280×720,
  390×844 and 375×667.
- **Best Sellers header** (user request): in Editorial the row's header is
  one line, the heading with "View all" beside it, and no "Most Loved"
  label. The saved height goes to the card photographs: up to 500 px on
  desktop and 280 px on phones. Classic still prints the label, and the
  admin field says so. Re-measured exact at five sizes.
