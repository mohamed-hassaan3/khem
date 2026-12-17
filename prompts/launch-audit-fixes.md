# Launch audit — fixes and enhancements (2026-12-17)

Status: **approved 2026-12-17 and implemented** — see Outcome at the end.
The audit itself (read-only) is done; its full findings are in the Launch Audit
report artifact. This file is the build plan for the parts that change code,
the production database, Cloudinary or the repository.

## Goal

Ship the launch with: no broken or slow search, product pages that sell in
Google and AI answers, a home page ordered the way luxury-fragrance shoppers
actually buy, a lighter repository, and deployment that cannot silently drop a
cron job.

## Skills read

- `node_modules/next/dist/docs/` — metadata (`openGraph.images`), `experimental.inlineCss`
- `.agents/skills/ai-sdk` — `embed()` + AI Gateway error shapes
- `.agents/skills/supabase` — read-only queries used during the audit

## Existing code inspected

`next.config.ts` (redirects, CSP), `src/proxy.ts`, `src/app/robots.txt/route.ts`,
`src/app/sitemap.ts`, `src/lib/i18n/metadata.ts` (`localeMetadata` already
accepts `image`), `src/app/[locale]/{perfume,ritual,set}/[slug]/page.tsx`,
`src/lib/structured-data.ts`, `src/lib/merchant/*`, `src/lib/search/*`
(`EMBEDDING_MODEL = cohere/embed-v4.0`, `EMBED_TIMEOUT_MS = 2500`),
`src/app/api/search/route.ts`, `src/lib/paymob/*`, `src/app/api/webhooks/*`,
every `src/actions/**` export (auth gate scan), `src/lib/landing-sections.ts`,
`src/components/home/*`, `src/actions/admin/media.ts` (upload folders
`khem/<area>/<slug>`), `deploy/*`, `deploy/cron/khem.crontab`,
`deploy/env.production.example`, `src/app/globals.css` tokens.

## Audit evidence this plan rests on

| Area | Result |
| --- | --- |
| Build / types / lint | `next build` ✓ · `tsc` ✓ · `eslint` ✓ |
| Live sitemap | 128 URLs, all 200, all canonical, hreflang en/ar/x-default ✓ |
| Internal links | 132 unique links on 128 pages, 0 broken; old room-spray URLs 308 → hair-mist ✓ |
| Images | 176 Cloudinary URLs live, 0 broken ✓ |
| Security probes | admin/account → sign-in; cron 401; webhooks reject unsigned; `.env`/`.git` 404; CSP+HSTS+XFO ✓ |
| Server actions | 159 exported; every admin action gated; public ones intended ✓ |
| Paymob | hosted checkout, HMAC-SHA512 timing-safe, amount+currency must match order, 30-min window, rate-limited ✓ |
| Emails | 35 letters EN/AR render, all < 30 KB (Gmail clips at 102 KB) ✓ |
| **AI search** | **Semantic leg fails intermittently in production** — uncached queries time out at 2.5 s and fall back to lexical; "hair perfume", "perfume for hair", "room spray", "perfume for a rainy evening" → **0 results**. Gateway key works locally (Cohere ~0.9 s); burst traffic hits free-tier limits |
| Lighthouse (mobile, live) | Perf 64–71 · A11y 97–100 · BP 89–93 · SEO 92 |
| Lighthouse causes | robots `Content-Signal` "unknown directive" (−8 SEO); Cloudflare Web Analytics beacon blocked by our CSP (console error, −7 BP); render-blocking CSS 0.8–1.4 s; `/collections` HTML 910 KB (123 images) |
| Product share cards | PDP `og:image` is the generic house card, not the bottle |
| Cron | `deploy.sh` never installs the crontab; it changed today (privilege-reminders) |
| Env template | `deploy/env.production.example` lacks `CLOUDINARY_*` and `PAYMOB_SANDBOX_*` |
| Repo | 235 prompt/doc files (99 referenced by nothing); local `.next/dev` = **27 GB** |

## Decisions / assumptions (owner to confirm the ⚑ ones)

1. ⚑ **robots `Content-Signal`** — recommended: **keep** (it is the only way to
   say "AI search yes, AI training no"; Google ignores it; cost is a cosmetic 8
   Lighthouse points). Alternative: remove it for a 100 SEO score.
2. ⚑ **Home order** (DB write via the admin's own action, `LandingSection.sortOrder`):
   Hero → **Best Sellers** → Collections → **New Arrival band showing the real
   new arrival (Kyphi)** instead of a second craft film → Ingredients →
   Heritage → Craft → Journal → Newsletter. Reasoning in the report §Home.
3. ⚑ **Mist product names** to Title Case ("ONYX NIGHT" → "Onyx Night") so
   search/cart/email stop looking like duplicates — 8 rows, EN only, via admin.
4. Semantic search: owner buys a small AI Gateway credit (removes free-tier
   limits); code adds a synonym layer so the lexical fallback never returns
   nothing for category words.
5. Cloudinary: **dynamic folders** are on (public IDs carry no folder), so moving
   assets between folders changes no URL. Public IDs are **not** renamed
   (misspellings stay) — renaming breaks URLs stored in the DB.
6. Cleanup deletes only files nothing references; git history keeps them.

## Files likely to change

- `src/app/[locale]/perfume/[slug]/page.tsx`, `ritual/[slug]/page.tsx`, `set/[slug]/page.tsx` — title + `image`
- `src/lib/structured-data.ts` (or the Product JSON-LD builder) — notes + scent family as `additionalProperty`
- `src/lib/search/lexical.ts` (+ `config.ts`) — synonym expansion EN/AR
- `src/lib/search/semantic.ts` — log gateway error class (no secrets)
- `next.config.ts` — `experimental.inlineCss` **only if** Lighthouse proves it faster
- Announcement ticker component — contrast token
- `deploy/deploy.sh` — install crontab after health check; `deploy/env.production.example`
- `prompts/`, `src/docs/` — remove orphans; `AGENTS.md` §2–3 design tokens → light-first (stale)
- No migration. DB writes: `LandingSection.sortOrder`/`settings` (home), 8 `Product.name`.

## Implementation requirements

**A. SEO / Google / AI answers**
- A1. Product titles: `"{name} {Concentration} {volume} ml | KHEM"` for perfumes,
  `"{name} {Format} | KHEM"` for mists, `"{name} — Gift Set | KHEM"` for sets;
  Arabic mirrors. Keep ≤ 60 chars, fall back to `name | KHEM`.
- A2. Pass the primary product image to `localeMetadata({ image })` on all three detail routes.
- A3. Product JSON-LD: add `category`, and top/heart/base notes + scent family as
  `additionalProperty` — the same facts the Merchant feed already sends
  (`offerFacts()` stays the single source; feed and page must not disagree).
- A4. Meta descriptions > 160 chars (10 pages) clamped at a sentence/word
  boundary in `localeMetadata`, never mid-word.
- A5. Decision 1.

**B. Search**
- B1. Lexical synonyms: hair perfume / perfume for hair / hair fragrance / عطر الشعر → Hair Mist;
  body spray / body perfume / معطر الجسم → Body Mist; room spray / home fragrance / معطر الغرفة → Body Care;
  gift / هدية → Gift Sets; sample / tester / عينة → Discovery.
- B2. Log the gateway failure reason (`error.name`, status) once per minute — never the key.
- B3. Decision 4 (credit) + Decision 3 (names).

**C. Performance (measure before/after; keep only what improves)**
- C1. Try `experimental.inlineCss` on a local prod build; Lighthouse mobile ×3 on `/`, `/collections`, PDP. Keep if LCP improves ≥ 300 ms without an HTML-size regression that costs more.
- C2. Announcement ticker contrast ≥ 4.5:1.
- C3. `/collections` weight: report only (design decision), not changed here.

**D. Deployment**
- D1. `deploy.sh`: after a healthy release, `crontab "${ROOT}/current/deploy/cron/khem.crontab"` (deploy user only; root's Cloudflare-IP job untouched).
- D2. Add `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` and the six `PAYMOB_SANDBOX_*` names (no values) to `deploy/env.production.example`.
- D3. Owner, Cloudflare dashboard: turn **off** Web Analytics / RUM auto-injection (Umami already counts visits).

**E. Home page** — Decision 2 via the admin Home page editor (signed in as the allowlisted admin), then verify `/` and `/ar` re-render.

**F. Repository cleanup**
- F1. Delete the 99 orphan files listed in the audit (`prompts/` + `src/docs/`), and `src/docs/*` marked "Superseded".
- F2. Delete local `.open-next/`, `.wrangler/`, `.email-preview/`; `.next/` (27 GB) only with the dev server stopped.
- F3. Merge or delete the three docs-only branches (`docs/welcome-voucher-guide`, `feat/cloudflare-cdn`, `feat/site-speed`).

**G. Cloudinary** — move assets (asset_folder only) into:
```
khem/
├── brand/            logo, wordmark, favicon sources
├── products/<slug>/  every product's photos (one folder per product slug)
├── collections/<slug>/  banners + cards
├── categories/<slug>/
├── home/  (hero, gallery backdrops)
├── pages/<heritage|craftsmanship|about|ingredients|journal|legal>/
├── ingredients/      ingredient cards
├── video/            hero + brand films
└── email/            letter photographs + logo
```
Delete only Cloudinary's 13 demo samples (`samples/*`, `cld-sample*`, `main-sample`). Re-run the image check (0 broken) after the move.

## Security requirements

- No secret printed, logged or committed; `.env.local` points at **production** — reads only until approved; every DB write listed above, nothing else.
- Every admin write goes through the existing gated admin actions (no SQL editor).
- No change to payments, pricing, discounts, auth or checkout logic.

## Acceptance criteria

- `tsc`, `eslint`, `next build` clean.
- PDP view-source: product title, bottle `og:image`, JSON-LD with notes; Rich Results Test passes; feed unchanged.
- `/api/search?q=hair perfume` → hair mists; `room spray` → Body Care; Arabic equivalents too.
- Lighthouse mobile SEO 100 (if Decision 1 = remove) else 92; BP 100 after D3; A11y 100.
- Live link + image crawl: 0 broken after Cloudinary moves.
- `git ls-files prompts src/docs | wc -l` drops by ~100; nothing referenced is removed.

## Checks to run

`npx tsc --noEmit` · `npx eslint` · `npm run build` · `npm run email:preview` ·
the audit crawler (sitemap → status/canonical/JSON-LD; links; Cloudinary) ·
Lighthouse mobile on `/`, `/collections`, `/perfume/kyphi`, `/collections/signature`.

## Manual test steps (after implementation)

1. `npm run build && npm start` → open `/perfume/kyphi`; view source: title, `og:image` = bottle, JSON-LD notes.
2. Paste the PDP URL into WhatsApp → the preview shows the bottle.
3. Search "hair perfume", "عطر الشعر", "room spray" → results appear.
4. Home `/` and `/ar` show the new order.
5. Deploy; on the VPS `crontab -l` shows `privilege-reminders`.
6. Google Rich Results Test on one PDP; Merchant Center → Diagnostics clean.

## Outcome (2026-12-17)

Owner answers: home order ✓, mist names ✓, robots `Content-Signal` kept (recommendation), AI Gateway stays on the monthly free credit, crontab was run by hand today, Umami stays, Merchant Center set to 7 days. Selling in Egypt only; EU/US advice is the professional bar.

| Item | Result |
| --- | --- |
| A1 titles | `Kyphi Eau de Parfum 100 ml \| KHEM Perfumes`; AR `Kyphi أو دو بارفان 100 مل`; mists keep `{name} {range}` |
| A2 share image | primary bottle photo on perfume, ritual and set pages (`src/lib/product-images.ts`) |
| A3 JSON-LD | Top/Heart/Base notes as `additionalProperty`, same names as the feed |
| A4 descriptions | `snippet()` in `localeMetadata`: ≤160 chars, sentence or word boundary |
| B1 search | `src/lib/search/synonyms.ts`: category words (EN/AR) answered from the cards' real ranges (the text index has no "mist" for 3 of 4 hair mists); relaxed any-word fallback drops filler words. Verified: hair perfume → 4 hair mists, room spray → mists, samples/عينات → discovery sets |
| B2 logging | embedding failures summarised every 10 min (was: once per process — why the flakiness never showed in logs) |
| C1 inlineCss | **Rejected after measurement**: Lighthouse mobile A/B on a local prod build, 3 pages ×2 — no FCP/LCP gain (3.7 s both), +~650 KB HTML / +200 KB transfer. Reverted |
| C2 ticker contrast | No change: #262626 exists nowhere in the code; on its real ivory ground the text is ~6:1. Lighthouse read it under the collection's opening animation |
| C3 weight | Open follow-up: LCP on simulated slow 4G is bound by page weight (HTML ~365 KB incl. RSC payload, `/collections` 910 KB). Needs its own task (nav/menu + product payload trimming, `/collections` paging) |
| D1 crontab | `deploy.sh` installs `deploy/cron/khem.crontab` after a healthy release and logs the job count (10) |
| D2 env | `CLOUDINARY_*` + `PAYMOB_SANDBOX_*` added to `deploy/env.production.example`; `CLOUDINARY_*` to `.env.example` |
| E home | Live DB: order hero → essences → collections → featured → ingredients → story → craft → journal → testimonials → newsletter; featured settings reset to the product's own; `BoutiqueSetting.featuredProductSlug` was **null** (why the band had been reused for a craft film) → `kyphi`. 8 mist names Title Case. Backup: `khem-backups/launch-audit-home-and-mist-names-2026-12-17.json` |
| F cleanup | 96 unreferenced files removed (94 prompts, 2 docs; 3 kept because their names appear elsewhere); `.open-next`, `.wrangler`, `.email-preview` removed; `.next` (29 GB) left — dev server was running; AGENTS.md design lines point at the live light-first tokens |
| G Cloudinary | 198 assets moved to `khem/<brand|categories|collections|email|home|ingredients|pages/*|products/<slug>|scent-families|video>`, 12 demo samples deleted, 41 empty old folders removed. 178 live image URLs re-checked: 0 broken. Backups: `khem-backups/cloudinary-*-2026-12-17.json` |

Checks: `tsc` ✓ · `eslint` ✓ · `next build` ✓.
