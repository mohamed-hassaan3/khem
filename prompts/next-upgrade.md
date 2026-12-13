# Next.js security upgrade (16.3.4 → 16.4.6)

Branch: `chore/next-upgrade` (from `origin/main` @ 054e0e0), worked in the
worktree `../khem.worktrees/next-upgrade`. The owner deploys.

## Goal

Close the Next.js advisories that `npm audit` reports against the installed
16.3.4, with the smallest change that does it. No feature work, no refactors,
no changes to pricing, payments, validation, auth or data logic.

## Skills read

- `AGENTS.md` (workflow, VPS hosting, one Next process, CSP, Clerk rules §10).
- `node_modules/next/dist/docs/` — to be re-read for 16.4 after install if the
  build surfaces a behaviour change.
- `clerk`, `supabase`, `ai-sdk`: not needed; none of their code changes.

## Existing code inspected

- `package.json` / `package-lock.json`: `next` ^16.3.4 (locked 16.3.4),
  `eslint-config-next` ^16.3.4, `react`/`react-dom` 19.2.4 (exact),
  `@clerk/nextjs` 7.7.4, `zod` ^4.4.3 (locked 4.4.3), `sharp` 0.35.4 (transitive
  via `next`).
- `next.config.ts`: `experimental.optimisticRouting: false` (load-bearing — the
  `/[locale]` rewrite breaks prefetch without it), `images.remotePatterns`
  (Supabase comment bucket, Unsplash), `allowedDevOrigins`, CSP headers,
  `redirects()`. No `dangerouslyAllowSVG`.
- Route handlers all `runtime = "nodejs"` (no Edge runtime).
- No `next/og` / `ImageResponse`, no `'use cache'`, no `draftMode` anywhere in
  `src/`.

### `npm audit` today (relevant part)

| Package | Installed | Fixed in | Why it matters here |
| :-- | :-- | :-- | :-- |
| `next` | 16.3.4 | **16.4.5+** | Self-hosted SSG/ISR cache poisoning (GHSA-mcj8-r9mp-w47p, GHSA-4jqv-mc3x-m676) and cross-client response injection (GHSA-pc58-hwjq-p385) apply directly — we self-host with ISR. Image Optimizer SSRF (GHSA-cjq9-62q9-8jv4) and Server Actions DoS (GHSA-p3m5-59mp-jv5r) apply too. The `next/og`, `use cache`, Edge-cookie and Draft Mode ones don't apply (features unused), but the same bump fixes them. |
| `sharp` | 0.35.4 | 0.35.5 | Used by the image optimizer (librsvg CVE). Next 16.4.6 requires `^0.35.5`, so this comes with the bump. |
| `zod` | 4.4.3 | 4.6.6 | Memory exhaustion on oversized constrained collections. Zod validates Server Action input. |
| dev-only (`cross-spawn`, `brace-expansion`, `minimatch`, `js-yaml`, `typescript-eslint`, `source-map-js`) | — | non-breaking fixes | Build/lint tooling only; not shipped. Fixed by `npm audit fix` where non-breaking. |

## Decisions

1. **Target `next@16.4.6`, not 16.5.1.** 16.4.6 is the newest patch on the
   16.4 line and is outside every advisory range (all end at ≤16.4.4). 16.5 is a
   minor release with new behaviour we'd have to audit; it can be a separate
   task. Both versions still accept `experimental.optimisticRouting` (checked in
   the published config schema), so either would keep our config valid.
2. `eslint-config-next` moves with it to `16.4.6` (versions are kept in lockstep).
3. `zod` → `^4.6.7` (latest 4.x, same major).
4. `react`/`react-dom` stay at 19.2.4 — no advisory against them, peer range
   satisfied, and `@clerk/nextjs` 7.7.4 accepts `~19.2.3`. Not touched.
5. `@clerk/nextjs` stays at 7.7.4 — its peer range (`^16.1.0-0`) accepts 16.4.6.
6. Run `npm audit fix` (never `--force`) for the dev-only chain, then accept
   whatever remains only if it is dev-only and needs a breaking bump; list it in
   the commit body.
7. If 16.4.6 breaks the build in a way that needs code changes beyond a few
   lines, stop and report rather than refactor.

## Files likely to change

- `package.json` (`next`, `eslint-config-next`, `zod` ranges)
- `package-lock.json`
- Nothing in `src/` is expected. If a type or lint error appears from the new
  versions, the fix is minimal and called out separately.

## Implementation requirements

1. In the worktree, copy `node_modules` from the main checkout with
   `cp -Rc` (Turbopack refuses a symlinked one), then
   `npm install next@16.4.6 eslint-config-next@16.4.6 zod@^4.6.7`.
2. `npm audit fix` (no `--force`).
3. Confirm the lockfile resolves `next` 16.4.6, `sharp` ≥ 0.35.5, `zod` ≥ 4.6.6.
4. Copy `.env.local` into the worktree for the build/smoke test only — it is
   git-ignored and must never be committed.
5. Commit by explicit path only: `git add package.json package-lock.json
   prompts/next-upgrade.md`. Message `chore(deps): next 16.4.6 and zod 4.6.7
   for security advisories`, body listing the advisories closed and any audit
   items left. No push until the owner says so.

## Security requirements

- No change to CSP, headers, `images.remotePatterns`, redirects, proxy, auth
  gates, Paymob HMAC or Server Actions.
- `npm audit --omit=dev` must report **zero** vulnerabilities in production
  dependencies after the change.
- No secrets in the commit; `.env.local` stays untracked.

## Acceptance criteria

- `next` 16.4.6 in the lockfile; `npm audit --omit=dev` clean.
- `npx tsc --noEmit` clean; `npm run lint` no new errors.
- `npx tsx --test scripts/*.test.ts` — all 99 pass.
- `npm run build` succeeds; route table comparable to before (no route
  unexpectedly flips static ↔ dynamic).
- Local smoke test passes (below), with no new console errors.

## Checks to run

```bash
npm audit --omit=dev
npx tsc --noEmit
npm run lint
npx tsx --test scripts/*.test.ts
npm run build && npm run start   # smoke test against the production build
```

## Manual test steps (local, `next start` on the production build)

1. `/` and `/ar` render; click through Nav to `/collections`, a collection, a
   perfume — **client navigations must not full-reload** (the
   `optimisticRouting: false` regression check; watch the Network tab for
   document requests).
2. A product image loads via `/_next/image` (optimizer + new sharp).
3. Add to bag → cart drawer → `/cart` → `/checkout`; the page loads and the
   form validates (no payment completed locally).
4. Visit `/checkout/confirmed?merchant_order_id=<any>` style return hop
   (Paymob return) — it renders its not-found/pending state without a 500.
5. Sign in as the `.env.local` test admin → `/admin` loads; an admin list page
   (orders, products) renders.
6. `/account` → Clerk `<UserProfile>` renders; navigate client-side from a
   public page into `/account` (the Clerk singleton regression from
   `prompts/clerk-account-navigation-fix.md`).
7. `/sitemap.xml` and `/feeds/google-merchant.xml` return 200 XML.

## After merge (owner)

On the VPS: `git pull`, `npm ci`, `npm run build`, `pm2 reload` per
`src/docs/hostinger-vps.md`; then repeat steps 1, 2 and 6 on production.

## Outcome (2026-12-13)

Executed as planned. Resolved: `next` 16.4.6, `@next/*` 16.4.6,
`eslint-config-next` 16.4.6, `zod` 4.6.7, `sharp` 0.35.6; `npm audit fix` also
moved `typescript-eslint` 8.75.0, `cross-spawn` 7.1.2, `js-yaml` 4.3.3,
`source-map-js` 1.3.0. React 19.2.4 and `@clerk/nextjs` 7.7.4 unchanged.
No file in `src/` changed.

**Audit:** `npm audit` → 0 vulnerabilities (prod and dev).

**Checks:** `tsc --noEmit` clean · `eslint` clean · `next build` clean with no
warnings · 99 unit tests pass, plus 24 in `scripts/merchant-feed.test.ts`
(that file needs `--conditions=react-server`, as its header says; it fails
without the flag on 16.3.4 too).

**Behaviour audit, 16.3.4 vs 16.4.6.** The same commit was built twice
and served side by side (`:3101` old, `:3100` new) against the same data:
- Route table: all 127 routes keep the same static/SSG/dynamic type.
- `/feeds/google-merchant.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`:
  byte-identical.
- Visible text and parsed JSON-LD of `/`, `/ar`, `/heritage`, a collection, a
  PDP (en + ar), a ritual, `/journal`, `/about`, `/cart`, `/checkout`: identical.
- Docs diff 16.3.4 → 16.4.6 reviewed for what this site uses. Removed
  `appNewScrollHandler` (unused here); `fill` images without `sizes` (none
  here); the optimizer now strictly rejects SVG (the one SVG `<Image>` is
  served raw, as before).

**Smoke test on the 16.4.6 production build:**
- HTTP sweep of 34 routes: expected codes. Anonymous `/account` and `/admin`
  get 307 to sign-in; the moved-category 308s hold.
- Image optimizer: Cloudinary → AVIF 200. SVG, a foreign host and
  169.254.169.254 all → 400.
- Webhooks: Clerk unsigned → 400; cron without secret → 401. Paymob → 500
  only because `PAYMOB_HMAC_SECRET` is unset locally (the route's own guard).
- Client navigation (`optimisticRouting: false` check): 8 storefront links,
  back button, Arabic tree, 25 admin pages and 5 account tabs. All soft
  navigations, no reloads, correct headings.
- Add to bag → drawer → `/cart` → `/checkout`. Server Action
  `previewDiscount` round-trips: "This code is not valid."
- Signed in as the test admin: `/admin` dashboard and every section render.
  Client navigation from `/heritage` into `/account` → Profile mounts Clerk
  `<UserProfile>` (86 Clerk elements) with no crash, and a hard load works too.

**Found, not caused by the upgrade (identical on 16.3.4, left alone):**
1. On prerendered English pages, `usePathname()` returns the internal
   `/en/...` path. After a fresh build, the language switcher links to
   `/ar/en/<page>` and the signed-out account icon to
   `/sign-in?redirect_url=%2Fen%2F<page>`, both 404s
   (`LocaleRegionSwitcher.tsx` and the Nav sign-in link). A plain click on the
   switcher still lands correctly. New-tab opens, crawlers and the
   post-sign-in return do not. Live pages lose it once ISR regenerates them,
   and every deploy brings it back. Separate fix.
2. Side effect of the test run on the live DB: the admin walk clicked the
   bell entry "New order KHEM-2026-1197", which marked that one admin
   notification read (`admin_notification_reads`, global). Nothing else was
   written.
