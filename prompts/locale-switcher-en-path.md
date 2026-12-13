# English pages: links built from `/en/...` instead of the visitor's URL

Branch: `fix/locale-en-path` (from `origin/main` @ 054e0e0), worktree
`../khem.worktrees/locale-en-path`. Independent of `chore/next-upgrade`: no
shared files, and the bug behaves identically on Next 16.3.4 and 16.4.6.

## Goal

On English pages, every client component that reads the current path must
see the URL the visitor actually has (`/heritage`), never the internal
rewrite target (`/en/heritage`). After the fix:

- the language switcher on `/heritage` links to `/ar/heritage`, not
  `/ar/en/heritage` (404);
- the signed-out account icon links to
  `/sign-in?redirect_url=%2Fheritage`, not `%2Fen%2Fheritage`. Today that
  sends the visitor to a 404 after they sign in.

No visual change. No change to the proxy, routing, auth gates or data.

## The bug, as found (2026-12-13, Next upgrade smoke test)

`src/proxy.ts` rewrites unprefixed English URLs into the `/[locale]` tree
(`/heritage` → `/en/heritage`). The bundled Next docs
(`use-pathname.md` › "Avoid hydration mismatch with rewrites") say a
**prerendered** page's HTML is generated for the *source* pathname. So during
prerender and hydration, `usePathname()` returns `/en/heritage`.

`stripLocale()` only strips non-default locales (`/ar`), so `/en/heritage`
passes through as the "locale-agnostic" path and gets re-prefixed:
`localizePath("ar", "/en/heritage")` → `/ar/en/heritage`.

Observed:
- Fresh local production build: SSR **and** hydrated links wrong on `/`,
  `/heritage`, `/collections`, `/journal` and the other prerendered pages.
  Dynamic pages (`/search`, PDPs rendered on demand) are correct.
- Live site: `/heritage` HTML carries `/ar/en/heritage` and
  `redirect_url=%2Fen%2Fheritage`. Both URLs 404 live. A pre-JS crawler,
  "open in new tab", and the post-sign-in return all hit the 404. A plain
  left-click on the switcher still lands correctly. Every deploy re-creates the
  bad HTML until ISR regenerates each page.

## Skills read

- `AGENTS.md` §8 (rewrite, `as-needed` prefixing), §10.2 (Clerk on the
  client).
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-pathname.md`
  (rewrites + prerender note above).
- `clerk`, `supabase`, `ai-sdk`: not needed.

## Existing code inspected

- `src/lib/i18n/config.ts`: `localizePath`, `stripLocale`, `normalizePath`.
- `src/proxy.ts`: `localeRewrite()` (unprefixed → `/en/...`; a public
  `/en/x` becomes `/en/en/x` → 404, which is intended), and the
  `stripLocale(request.nextUrl.pathname)` account/admin gate.
- `src/lib/auth-redirect.ts`: `signInPathWithReturn`,
  `sanitizeAuthRedirect`.
- Every `usePathname()` consumer, below.

## Decisions

1. **`stripLocale()` is not changed.** The proxy calls it on real request
   URLs. Teaching it to strip `/en` would make a public `/en/account` look
   like an account path and change what `/en/*` answers. The fix lives on the
   client side only.
2. New pure helper in `src/lib/i18n/config.ts`:
   `publicPathname(pathname: string): string` maps the internal default-locale
   tree back to the public URL: `/en` → `/`, `/en/heritage` → `/heritage`. It
   leaves everything else untouched (`/ar/...`, `/heritage`, `/engraving`). It
   uses `normalizePath` for safety, like its siblings.
3. New client hook `src/hooks/use-public-pathname.ts`:
   `usePublicPathname()` = `publicPathname(usePathname() ?? "/")`. The server
   render and the client compute the same value, so this also removes the
   hydration mismatch the docs warn about. No `useEffect` deferral and no
   flash.
4. Every client consumer of the path switches to the hook. That's
   consistent and cheap, and it fixes the same class of bug wherever it hides:

   | File | What reads the path | Effect today on a prerendered EN page |
   | :-- | :-- | :-- |
   | `components/i18n/LocaleRegionSwitcher.tsx` | switcher hrefs | `/ar/en/...` 404 (**the reported bug**); also fix its stale comment |
   | `components/Nav.tsx` | `signInPathWithReturn(locale, pathname)`, `routePath` variant, menu/drawer keys | `redirect_url=/en/...` 404 (**reported**) |
   | `components/i18n/LocaleLink.tsx` | `samePage` check | harmless today (both sides stripped the same way); switched for consistency |
   | `components/consent/CookieConsent.tsx` | `onProductPage` regex | product-page layout of the banner missed on prerendered PDPs |
   | `providers/session-provider.tsx` | `CLERK_ROUTE` regex | Clerk-route detection misses `/en/account` |
   | `components/NavigationProgress.tsx` | `here` vs `window.location` | compares `/en/x` with `/x` |
   | `components/StorefrontOnly.tsx`, `marketing/OfferPopup.tsx`, `account/AccountTabBar.tsx`, `account/AccountSidebar.tsx`, `admin/AdminShell.tsx` | `stripLocale(pathname).path` | route matching off on prerendered pages |
   | `providers/cart-drawer-provider.tsx` | open-on-path key | equality only, unaffected; switched for consistency |
   | `admin/AdminSearch.tsx`, `admin/MovementDateRange.tsx`, `admin/CampaignDispatch.tsx` | `router.replace(pathname?…)`, locale | admin is dynamic so unaffected today; switched so a future static admin page can't `replace()` into `/en/...` |

5. Each file changes only its import and the one `usePathname()` call (plus
   the switcher's comment). No other edits.

## Files likely to change

- `src/lib/i18n/config.ts` (add `publicPathname`)
- `src/hooks/use-public-pathname.ts` (new)
- The 15 consumers in the table above
- `scripts/locale-path.test.ts` (new unit tests)
- `prompts/locale-switcher-en-path.md` (this file + outcome)

## Implementation requirements

- `publicPathname` is pure, exported, typed, and documented next to
  `stripLocale`. Its doc comment says why it exists (the rewrite and
  prerender) and why `stripLocale` doesn't do this (the proxy).
- The hook file starts with `"use client"`. It imports only `next/navigation`
  and `@/src/lib/i18n/config`.
- Strict TS, no `any`. No new dependency.
- Commit by explicit path only. No push until the owner says so.

## Security requirements

- Proxy, auth gates, `sanitizeAuthRedirect` and `requireAdmin` untouched.
- `redirect_url` still goes through `sanitizeAuthRedirect`. The fix only
  changes the input from `/en/x` to `/x`, both same-origin paths.
- `publicPathname` must never return a protocol-relative or non-`/` path.
  It goes through `normalizePath`, and the tests cover `//evil`.

## Acceptance criteria

- On a **fresh production build** (the worst case), the SSR HTML and the
  hydrated DOM of `/`, `/heritage`, `/collections`, `/journal` and a PDP
  contain no `href="/en…"`, no `href="/ar/en…"` and no
  `redirect_url=%2Fen`.
- The switcher on `/heritage` → `/ar/heritage`. On `/ar/heritage` → `/heritage`.
  On `/` ↔ `/ar`.
- Signed-out account icon on `/heritage` →
  `/sign-in?redirect_url=%2Fheritage`. Signing in returns to `/heritage`.
- No React hydration warnings in the console on those pages.
- Public `/en/about` still 404s. `/admin` and `/account` anonymous still 307
  to sign-in.
- Arabic pages unchanged (`/ar/heritage` switcher → `/heritage`).
- tsc, eslint, the unit tests (existing + new) and `next build` are clean.
  The route table is unchanged.

## Checks to run

```bash
npx tsc --noEmit
npm run lint
npx tsx --test scripts/*.test.ts            # merchant-feed needs the flag below
npx tsx --conditions=react-server --test scripts/merchant-feed.test.ts
npm run build && npx next start -p 3100
```

Then the HTML grep and the browser checks from the acceptance criteria. The
same pages are compared against a build of `origin/main` for the before/after.

## Manual test steps (after implementation)

1. `npm run build && npm run start` (a fresh build is the case that shows the
   bug; dev mode does not prerender).
2. Open `/heritage` and view source: the language links are `/ar/heritage`,
   and the account icon's link ends `redirect_url=%2Fheritage`.
3. Right-click the Arabic option → Open in new tab → lands on `/ar/heritage`
   (not a 404).
4. Signed out, click the account icon on `/heritage`, sign in → you're back on
   `/heritage`.
5. Repeat 2–3 on `/` (→ `/ar`) and on `/ar/heritage` (→ `/heritage`).
6. On a product page, the cookie banner and the Nav purchase variant look as
   they did before.
7. After deploy: view source on live `/heritage` right after the restart.
   The links are correct from the first request, not only after ISR.

## Outcome (2026-12-13)

Implemented as planned:
- `publicPathname()` added to `src/lib/i18n/config.ts`.
- `usePublicPathname()` added in `src/hooks/use-public-pathname.ts`.
- All 15 consumers switched (import plus the one call each), and the
  switcher's comment corrected. `usePathname()` is now called only inside the
  hook.
- `stripLocale` and `src/proxy.ts` untouched.

**Checks:** tsc clean · eslint clean · `next build` clean, route table
identical to `main` · unit tests 106/106 (7 new in
`scripts/locale-path.test.ts`) + merchant feed 24/24.

**Fresh production build, before → after:**
- SSR HTML of `/`, `/heritage`, `/collections`, `/journal`, `/about`, a PDP,
  a collection, `/ar`, `/ar/heritage`, `/search`. Before: `/ar/en/...` and
  `redirect_url=%2Fen...` on the prerendered pages. After: none. Every sign-in
  link carries the real path.
- Hydrated: switcher `/heritage` ↔ `/ar/heritage`, `/` ↔ `/ar`, PDP correct.
  The Arabic link opened directly → 200. No hydration warnings in the console.
- Sign-in from `/heritage`'s account link → signed in → back on `/heritage`.
  Before, this was a 404.
- Proxy unchanged: `/en` and `/en/about` → 404; anonymous `/admin` and
  `/account` → 307 to sign-in.
- Regression pass: soft navigation and the progress bar, account and admin
  active states, admin shell (no storefront footer), Nav purchase variant
  ("Back to Noir") and checkout variant: all as before.

**Second pass (owner asked for cookies and anything else that could break):**
- Cookie banner, fresh browser at 1440 px: PDP and ritual at the start side
  (left; clear of Add to Bag), `/` and `/heritage` at the end side. Arabic
  mirrors correctly. Accept and Decline both hide it and persist across reload.
- Welcome popup: opens on `/heritage` and `/journal`, never on `/perfume/…`
  (en + ar).
- Cart drawer: opens on add to bag and from the header bag, closes on Esc and
  after following a link inside it.
- Admin: product search → `/admin/products?q=kyphi`; sales date range →
  `/admin/sales?from=2026-12-01`. No `/en` in either.
