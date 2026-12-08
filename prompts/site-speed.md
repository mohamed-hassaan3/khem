# Site speed: measure from the live site, then fix what it actually shows

Opened by the owner on 2026-12-06 ("the next task: Site speed"). Builds on
`prompts/performance-intro-fonts-hero-cookie.md`,
`prompts/lcp-priority-and-clerk-weight.md` and `prompts/clerk-load-only-where-needed.md`.
Read their "Outcome" sections before changing anything they touched.

## Goal

Bring every storefront page to a **steady 95+ mobile Lighthouse Performance on
the live site**, and make the first visit faster for real visitors in Egypt,
**without changing how KHEM looks once it has loaded** (the intro included).

## Skills read

- `AGENTS.md` (workflow, motion rules, §6 hosting: VPS, nginx, one `next start`, no Vercel features).
- `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md` (`prefetch`: `"auto"`/`null`, `true`, `false`; `false` also disables hover prefetch).
- `deploy/` + `src/docs/hostinger-vps.md` (nginx config, `NEXT_DEPLOYMENT_ID`).
- No Clerk, Supabase or AI SDK change, so those skills are not needed.

## What was measured before writing this (2026-12-06)

### The "~70 / FCP 3.5 s" baseline was a local artefact

Live (`khemperfumes.com`) serves **this exact build**. The CSS hash matches, and
`?dpl=93f0873d63f9` is main HEAD. Lighthouse 13, mobile, run from this Mac:

| Page | Live perf (runs) | Live FCP | Live LCP | Live CLS | Local `next start` |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `/` | 90 · 85 · 90 | 1.5–1.7 s | 1.7–3.1 s | **0.079** | 64 (FCP 3.7 s) |
| `/ar` | 93 · 87 | 1.4–1.6 s | 2.5–3.3 s | 0.003 | — |
| `/perfume/onyx-night` | 92 · 99 · 89 | 1.4–1.6 s | 1.8–2.4 s | 0.002 | 70 (FCP 3.5 s) |
| `/collections/signature` | 97 | 1.4 s | 2.5 s | 0.005 | — |
| `/collections/body-care` | 94 · 99 | 1.4–1.5 s | 1.7–1.9 s | 0 | 72 (FCP 3.5 s) |
| `/collections/discovery-sets` | 92 · 98 | 1.6 s | 1.9–3.2 s | 0 | — |
| `/journal` | 93 · 99 | 1.5–1.7 s | 2.0 s | 0.001 | — |
| `/heritage` | 93 | 1.4 s | 3.2 s | 0 | — |

Local `next start` speaks HTTP/1.1. Lighthouse's simulation models that as
connection-limited, which makes the local runs pessimistic. **From now on, measure
against the live site (or a production build behind nginx/HTTP/2), never plain
`localhost`.**

### Where the remaining points go (live)

1. **Run-to-run swings come from the network, not the server.** Server time is
   ~0.11 s (TLS done → first byte), even when the page comes straight from the
   cache (`x-nextjs-cache: HIT`). But ~3 in 8 new TCP connections from here stall
   **1.4–2.3 s** before the handshake (5% ping loss). Hetzner's site, also in
   Germany, shows the same stalls from here; Google (local POP) does not. That
   points to the route between Egypt and Germany, which visitors in Egypt
   probably share. This is a hosting/CDN question, not a code one (Part C).
2. **Home LCP is the intro logo, and it is fetched last.**
   `CinematicIntro.tsx` renders it with `fetchPriority="low"` (set when the intro
   ran on every page). Since the intro became home-only it *is* the home page's
   first view, and the LCP element on `/` and `/ar`.
3. **Every other page still downloads that logo (11 KB) and never shows it.**
   `#khem-intro` is `display:none` there (`globals.css` ~2461), but an eager
   `<img>` still loads.
4. **Home CLS 0.079**: one shift of the hero copy block
   (`div.sticky > section > div.grid > div.grid`, "MAISON DE PARFUM · CAIRO…").
   Lighthouse attributes it to the Cinzel webfont arriving (and names the intro
   art as "media lacking explicit size", though its box is `display`-controlled).
   Fonts are `preload: false` on purpose (`src/lib/fonts.ts`): both locales'
   faces are reachable from the one layout.
5. **The main stylesheet downloads twice.** `3f0ep9yvxpdhp.css?dpl=…` (39 KB)
   comes from the HTML, then the same file is requested again ~0.9 s later
   **without** `?dpl`, at VeryHigh priority, competing with the LCP image. The
   HTML references only the `?dpl` URL, so the client runtime adds the second
   one. It appears together with the route prefetches.
6. **~20 header/footer links prefetch on load: ~157 KB of RSC on every landing**,
   including `/cookie-policy`, `/sign-in`, `/ingredients`. They start at ~1.4 s,
   before LCP on image-led pages (heritage LCP 3.2 s), so on a phone they share
   the bandwidth the hero needs.
7. **PDP: a 455 KB PNG shown at 56×108 px.** The bottle cut-out in
   `StickyPurchaseBar.tsx` is a raw `<img>` of the original 922×1152 Cloudinary
   PNG. Lighthouse estimates 442 KiB of savings.
8. Not worth changing: `hk.js` 1 h cache (deliberate: Umami upgrades), 15 KiB
   "legacy JavaScript" (framework polyfills), forced reflow ~33 ms (unattributed).

## Decisions and assumptions

- **No visual change.** The intro, fonts, hero, sticky bar, fades and timings
  look identical after this. Nothing here touches pricing, cart, checkout, auth
  or data logic.
- **The home Speed Index (5.5–7.5 s) is the intro by design.** The curtain is
  what is painted, so SI waits for it. It is not "fixed" here. The intro is a
  brand decision; the owner can revisit it separately.
- **Every fix is gated on measurement.** Each item records before/after on the
  live site (or a local production build behind HTTP/2 when it can't be deployed
  yet). An item that doesn't move its number is reverted, not kept "for good
  measure".
- **Part C (CDN) is a proposal only.** Nothing in this task changes DNS or the
  hosting path.

## Implementation requirements

### Part A — code (one commit per item, each revertable alone)

**A1. Home LCP: the intro logo loads first on home, and not at all elsewhere.**
- On the home routes (`src/app/[locale]/page.tsx`, and the
  `/home-preview/*` pages if they mount the intro), hint the logo early with
  `ReactDOM.preload(src, { as: "image", fetchPriority: "high", imageSrcSet, imageSizes })`.
  Get `src`/`srcSet` from `getImageProps()` with the **same** `src`, `sizes`
  (`"(min-width: 768px) 520px, 62vw"`) and quality the `<Image>` uses, so the
  browser reuses the response rather than fetching a second size.
- In `CinematicIntro.tsx`, the `<Image>` becomes `loading="lazy"` (drop
  `fetchPriority="low"`). Lazy images inside a `display:none` box are not
  fetched, so non-home pages stop downloading it. On home, the preload has
  already fetched it.
- Verify: home EN/AR LCP element is still the logo and LCP drops. Non-home
  pages show no `full-logo-transparent` request. The intro plays identically,
  including a returning session (`data-intro="off"` on home: one cached
  preload, acceptable).
- If the browser double-fetches (preload and `<img>` choose different
  candidates), fall back to keeping `loading="eager"` on home only, by passing
  a flag from the inline probe's decision. Report which one shipped.

**A2. Home CLS 0.079: find the cause by experiment, then fix that.**
- Measure three variants on a production build behind HTTP/2: (a) unchanged;
  (b) Cinzel/Inter preloaded for the **active locale only** (no second family's
  download, verified in the network panel); (c) explicit fallback metrics
  (`adjustFontFallback` / `size-adjust` on the fallback face) for Cinzel.
- Ship the smallest variant that brings home CLS to **≤ 0.01**. If neither font
  variant moves it, trace the real source (the sticky hero section, the
  announcement bar, the intro's removal) before changing anything, and report.
- `font-display: swap` stays. No `optional` (it would leave the fallback face
  on a slow first visit, which is a visual change).

**A3. The sticky bar's bottle cut-out is served at its displayed size.**
- `StickyPurchaseBar.tsx`: replace the raw `<img>` with `next/image`, with
  `sizes="(min-width: 640px) 68px, 56px"` and width/height set from the image's
  aspect (it is absolutely positioned, so no CLS). Keep `loading="lazy"`,
  `object-contain object-bottom`, the drop-shadow and the reveal transition.
  The cut-out stays transparent: AVIF/WebP keep alpha.
- Check the other raw `<img>` users (`Hero.tsx`, `HeroFilm.tsx`,
  `ProductFilm.tsx`, `InViewVideo.tsx`, `IntroCurtain.tsx`) for the same
  pattern. Fix any that ship an original-size file into a small box. Admin
  editors are out of scope.

**A4. Header and footer links prefetch on intent, not on load.**
- Add an opt-in to `LocaleLink` (e.g. `prefetchOn="intent"`): renders
  `prefetch={false}` and calls `router.prefetch(href)` on `pointerenter`,
  `focus` and `touchstart` (once per link). Use it on the Nav (desktop bar,
  mega-menu, mobile menu) and the Footer only. Product cards and in-page links
  keep Next's default.
- Verify: a landing on `/heritage` makes no `?_rsc=` requests until a link is
  hovered or touched. Hovering a nav link then clicking it navigates without a
  full reload. Back/forward and the `khem-page` view transition still work.

**A5. The duplicate stylesheet request: find out why, fix only with a supported setting.**
- Reproduce locally: `NEXT_DEPLOYMENT_ID=test npm run build && npx next start`,
  load a page, and record where the unversioned CSS request comes from
  (initiator in DevTools). Re-test after A4: if it was carried by the
  prefetches, it may already be gone.
- If a documented Next option removes it, apply it. If it's a framework bug,
  **do not patch `node_modules` or drop `NEXT_DEPLOYMENT_ID`** (it protects
  open tabs across deploys). Document the finding in this prompt's Outcome
  with the initiator, so it can be reported upstream.

### Part B — server (repo files only; applied on the next deploy)

**B1. Brotli for HTML/JS/CSS, if the stock package exists.** Only if Ubuntu
24.04's `libnginx-mod-http-brotli-filter` (and `-static`) is available on the
VPS: enable `brotli on` for text types in `khemperfumes.conf`, and turn off
Next's own compression for those responses so nothing is compressed twice.
Expected: HTML ~51–63 KB gzip → ~15–20% smaller. Record before/after with
`curl -H 'Accept-Encoding: br'`. If the module needs compiling, skip B1 and say
so; that isn't worth an unmanaged nginx build.

### Part C — proposal for the owner, not implemented here

**A CDN in front of the VPS (e.g. Cloudflare's free plan).** The biggest
remaining real-world cost is the network path from Egypt to Germany (finding 1),
which no code change can fix. A CDN ends TLS at a nearby edge, keeps a warm
connection to the VPS, and can cache `/_next/static` and the optimised images
at the edge. It touches DNS, TLS, nginx real-IP handling and Umami's visitor
geography, so it gets its own prompt if the owner wants it.

## Files likely to change

- `src/app/[locale]/page.tsx` (+ `home-preview` pages if they mount the intro): A1
- `src/components/intro/CinematicIntro.tsx`: A1
- `src/lib/fonts.ts` and/or `src/app/[locale]/layout.tsx`: A2 (only the variant that ships)
- `src/components/ecommerce/StickyPurchaseBar.tsx` (+ any raw-`<img>` file found oversized): A3
- `src/components/i18n/LocaleLink.tsx`, `src/components/Nav.tsx`, `src/components/Footer.tsx`: A4
- `deploy/nginx/khemperfumes.conf`, `deploy/provision.sh`, `src/docs/hostinger-vps.md`: B1 (only if viable)
- `prompts/site-speed.md`: Outcome section

## Security requirements

- No CSP change. Images stay on `'self'` (`/_next/image`) and `res.cloudinary.com`; no new origin.
- No new inline script; the pre-paint probe is untouched and still interpolates nothing.
- `ReactDOM.preload` gets only build-time constants (static-import URL), never request data.
- No change to auth, Server Actions, `src/proxy.ts`, the admin gate or the cache/revalidation windows.
- No dependency added to `package.json`.

## Acceptance criteria

Measured on the live site after deploy: **3 Lighthouse mobile runs per page,
median reported**, plus one PageSpeed Insights run per page from the browser
(Google's network, not affected by this Mac's route).

- `/`, `/ar`, `/perfume/onyx-night`, `/collections/signature`,
  `/collections/discovery-sets`, `/journal`, `/heritage`: **median Performance
  ≥ 95** on PSI mobile. Any page below that gets its cause named in the Outcome.
- Home CLS **≤ 0.01** (was 0.079). No page's CLS rises.
- Home LCP element is still the intro logo, requested with high priority before
  the fonts finish. No non-home page requests `full-logo-transparent`.
- PDP image bytes drop by ~400 KB. The sticky-bar bottle looks identical (EN + AR, 390 px and 1280 px).
- No `?_rsc=` request on landing until a nav or footer link is hovered, focused or touched.
- The main stylesheet is requested once, or the cause is documented (A5).
- The intro, fonts, colours, spacing and motion look unchanged (side-by-side screenshots, home + PDP, EN + AR, phone + desktop).
- `tsc`, `eslint`, unit tests and `next build` pass. The route table (prerendered count, revalidate values) is unchanged from before.

## Checks to run

```bash
npx tsc --noEmit && npx eslint && npx tsx --test scripts/*.test.ts && npx next build
# live, after deploy (3 runs per page, median):
lighthouse https://khemperfumes.com/<page> --only-categories=performance --output=json --chrome-flags="--headless=new"
curl -s -o /dev/null -w '%{size_download}\n' -H 'Accept-Encoding: br, gzip' https://khemperfumes.com/perfume/onyx-night
```

## Manual test steps (after deploy)

1. **Home, new private window, phone (or DevTools iPhone 14, "Slow 4G"):** the intro plays as before; in Network, the logo request starts early with High priority. Reload: no intro.
2. **`/heritage` in a new private window:** Network shows no `full-logo-transparent` and no `_rsc` requests. Hover "Collections" in the menu, then click: the page changes without a full reload.
3. **On a phone, tap a footer link:** it navigates normally.
4. **`/perfume/onyx-night`, scroll until the sticky bar appears:** the bottle cut-out is crisp, transparent and rises in as before. Its request is a `/_next/image` of a few KB.
5. **Home at 390 px:** watch the hero text as the page loads; it doesn't jump when the Cinzel font arrives.
6. **Repeat 1, 4 and 5 on `/ar`.**
7. **Run PageSpeed Insights** (pagespeed.web.dev, Mobile) on `/` and `/perfume/onyx-night`, and compare with the table above.

---

## Outcome (2026-12-08) — read before reusing this prompt

Branch `feat/site-speed` (from main `93f0873`). Local commits, not pushed.
Measured on a local production build with a probe that drives headless Chrome
at phone size (`412×823`) and records every request. Live numbers need a
deploy; see "Still to measure" below.

### Shipped

| Item | What changed | Measured (local prod build) |
| :-- | :-- | :-- |
| **A1** intro logo | `<CinematicIntro>`'s `<Image>` is `loading="lazy"`; the home route renders `<IntroLogoPreload>`, a `<link rel="preload" fetchPriority="high">` with the same `srcset`/`sizes` | Home: logo fetched once, by the parser, at **High** (was Low). Lighthouse `lcp-discovery-insight` **fails → passes**. `/heritage`, `/collections/signature`, `/journal`: **no logo request** (was 11 KB each). One request at 412 px and at 1440 px, so no double fetch. |
| **A3** sticky-bar bottle | `next/image`, `sizes="(min-width: 640px) 68px, 56px"` | **455,655 B PNG → 3,414 B AVIF** (phone) / 1,906 B (desktop). Screenshots EN + AR at 390 px: identical bottle, position, transparency and shadow. |
| **A4** prefetch | `LinkPrefetchScope` (`src/components/i18n/link-prefetch.tsx`) + `LocaleLink` support: `intent` = no viewport prefetch, `router.prefetch()` on pointer-enter / focus / touch-start | `/heritage` on a phone: **14 prefetched routes → 1** (`/`, the visible logo). |
| **A5** duplicate stylesheet | Nav sign-in icon `prefetch={false}` | Main stylesheet requested **once** on `/`, `/ar`, `/heritage`, PDP, collections (was twice). |

Whole first visit, same machine, main vs branch (Lighthouse network log):
`/` 72 → 48 requests, 1,073 → 957 KB · `/heritage` 65 → 36, 783 → 618 KB ·
`/collections/signature` 93 → 67, 1,014 → 871 KB · `/journal` 74 → 46, 772 → 610 KB.
Local *scores* did not move (64–73 both); local runs are dominated by the
HTTP/1.1 penalty described above, which is why live is the yardstick.

### What the measurements found (that the plan did not know)

- **A4: the source wasn't the header and footer.** It was chrome parked
  *off-screen*: the closed phone drawer (`-translate-x-full`, its right edge
  21 px off the screen, inside Next's 200 px viewport margin), the closed
  search panel (`translate-x-full`), the announcement marquee's duplicate
  track, and the cookie card's policy link. The footer only prefetches when
  scrolled to, so it was left alone. The drawer and search panel lift the
  scope when opened, so their links still prefetch as soon as they're visible.
- **A1: preload hints in a page's RSC payload run on prefetch.** Both
  `ReactDOM.preload()` and a `<link rel="preload">` element in a *Server*
  Component become an `HL` hint in the payload, and React acts on hints when a
  prefetch arrives. Every page prefetches `/` (the header logo), so every page
  downloaded the artwork anyway. The fix is that `IntroLogoPreload` is a
  **Client** Component: the payload holds a reference, the SSR still writes the
  `<link>` into `<head>`.
- **A5: the cause is Next 16 prerendering catch-all routes.** The prerendered
  payloads of `[[...sign-in]]`, `[[...sign-up]]` and `[...rest]` carry
  stylesheet hints **without** `?dpl=` (536 other payloads carry it). React
  then preloads the same CSS under a second URL. Initiator: React Flight's
  hint handler (`case "L"`). Verified by blocking only the `/sign-in`
  prefetch: the duplicate disappeared. `NEXT_DEPLOYMENT_ID` stays. A visit to
  `/sign-in` or a 404 still loads the CSS twice (once per session, harmless).
  **Worth reporting upstream** with: Next 16.3.4, Turbopack,
  `NEXT_DEPLOYMENT_ID` set, optional catch-all route prerendered via
  `generateStaticParams` on a parent segment.

### Not shipped

- **A2 (home CLS 0.079): root cause found, needs a design decision.** It isn't
  the fallback metrics. It's the hero's two buttons ("Explore →",
  "New Arrival", `flex-wrap gap-3`). With the fallback face each button is
  16–18 px wider; at 412 px the pair needs 366 px of a 364 px row, so it wraps
  to two rows (108 px), then unwraps to one (48 px) when Cinzel arrives. The
  60 px change moves the whole copy block. It happens for rows 332–366 px wide
  (≈ 380–414 px screens). Both font variants were tried:
  `adjustFontFallback: "Times New Roman"` still wraps (fallback `size-adjust`
  137%). Preloading is all-or-nothing in `next/font`: Arabic pages would
  download ~100 KB of English fonts. The shift happens under the intro curtain,
  so no visitor sees it; it costs ~1 Lighthouse point on home only.
  **Options for the owner:** (a) on phones, the two buttons share the row in two
  equal columns (`grid grid-cols-2`); (b) on phones, they stack full-width; or
  (c) leave it. **Owner decision (2026-12-08): (c), the layout stays as is.**
  Don't re-open this unless the owner asks.
- **B1 (Brotli) skipped.** Measured gain: ~9% (PDP HTML 63.1 → 53.0 KB, home
  51.4 → 44.0 KB, ~38 KB on a cold first visit). It needs a root package install
  on the VPS, an nginx change *and* `compress: false` in Next, all applied
  together. A deploy that ships the Next half alone would serve 380 KB
  uncompressed HTML. That risk is too large for the gain. A CDN (Part C) gives
  Brotli for free.

### Found on the way, outside this task

- **Local production builds hit a React hydration error (#418, text mismatch)
  on every product page.** React then re-renders from the root, which wipes
  `<html data-intro="off">`, and **the intro curtain plays on the product
  page**. It doesn't happen on live (checked 4×), in `next dev`, or because of
  A3 (reproduced with A3 reverted). It is something in the local environment
  (`.env.local` / data), so local PDP lab numbers are unreliable until it's
  traced. Should it ever reach production, the visible symptom is the curtain on
  a product page. Worth its own small task.

### Still to measure (after deploy)

Per the acceptance criteria: 3 Lighthouse runs per page against
`khemperfumes.com` plus PageSpeed Insights from the browser, for `/`, `/ar`,
`/perfume/onyx-night`, `/collections/signature`, `/collections/discovery-sets`,
`/journal`, `/heritage`. Expect: home LCP down (logo at High), PDP −450 KB,
~130–165 KB less on every first visit, stylesheet once.
