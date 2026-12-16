# Return window: 14 days → 7 days

## Goal

Change KHEM's return policy everywhere it is stated, so that:

- a customer has **7 days from delivery** to request a return or exchange (was 14);
- KHEM **refunds within 7 days** of the returned product reaching the house and
  passing inspection (was 14).

Everything else in the policy stays word-for-word: unopened/sealed only, EGP 80
change-of-mind return shipping, free return for damaged/faulty/wrong items,
discovery sets final sale, 3-day delivery.

## Owner decisions (2026-12-16)

| Question | Answer |
| :-- | :-- |
| Refund processing time ("refunds within fourteen days") | **Also 7 days** |
| Legal check against Egyptian Consumer Protection Law 181/2018 (14-day right) | **Owner confirmed 7 days is allowed — proceed** |
| Grandfather orders delivered before today | **No — 7 days for all orders** |

## Skills read

None of the listed skills apply (no auth, AI SDK or schema change). Supabase
rules from AGENTS.md §9 apply to the data migration.

## Audit — every place the window is stated

Searched the repo (EN digits/words, Arabic أربعة عشر / ١٤ / 14 يوم / أسبوعين,
"two weeks") **and every text/jsonb column of every table in the live database**
(read-only transaction).

### Customer-facing — must change

| # | Where | Surface | Now |
| :-- | :-- | :-- | :-- |
| 1 | `src/lib/merchant/policy.ts:32` `RETURN_WINDOW_DAYS` | Product JSON-LD `merchantReturnDays` (per product + Organization) → Google Shopping/Search | 14 |
| 2 | `src/lib/i18n/dictionaries/en.ts:1081` `product.trust.returns.title` | PDP trust badge + "Delivery & returns" accordion (perfumes, mists, sets) | "14-Day Returns" |
| 3 | `src/lib/i18n/dictionaries/ar.ts:889` same key | Arabic PDP | "إرجاع خلال 14 يومًا" |
| 4 | `src/lib/email/order-copy.ts:182` `delivered.detail` (EN) | "Your order has arrived" email | "within fourteen days" |
| 5 | `src/lib/email/order-copy.ts:244` (AR) | Arabic delivered email | "خلال أربعة عشر يومًا" |
| 6 | **Live DB** `LegalDocument` `return-exchange` `sections` | `/return-exchange` — 4 mentions: Returning a product, the email-us step, Exchanges, Refunds | "fourteen days" |
| 7 | **Live DB** same row `sections_ar` | `/ar/return-exchange` — same 4 | "أربعة عشر يومًا" |
| 8 | **Live DB** `LegalDocument` `terms-conditions` `sections` | `/terms-conditions` "Returns" | "fourteen days" |
| 9 | **Live DB** same row `sections_ar` | `/ar/terms-conditions` | "أربعة عشر يومًا" |

Live DB text matches `supabase/seed/directory.json` exactly (same 5 EN + 5 AR
sentences).

### Keep in sync (not customer-facing)

- `supabase/seed/directory.json` lines 626, 770, 894, 899, 958, 972, 1012, 1017, 1076, 1090 — so a fresh DB matches.
- Comments: `policy.ts:31`, `en.ts:1075-1078`, `ar.ts:887`.
- `scripts/merchant-feed.test.ts:285,287,349` — asserts `merchantReturnDays` 14.
- `src/docs/google-merchant.md:42,82` — runbook says 14 days.

### Checked — not affected

- Google Merchant **feed XML** carries no return days (policy lives in Merchant Center + JSON-LD).
- `DeliveryReturnsNote` reads the dictionary only; no number of its own.
- AI scent matcher / search: no returns text.
- Saffron journal article "two weeks a year", Umami "14 days kept", hero "fortnight" — unrelated.
- `supabase/sql/0097_*.sql` — historical migration, **left untouched** (the new migration supersedes it).
- `prompts/*.md` — historical design records, left untouched.

### Outside the codebase — owner must do

- **Google Merchant Center → Settings → Returns:** change 14 → 7 days. Google trusts Merchant Center over page markup; a mismatch can disapprove products.
- Any printed inserts, Instagram/WhatsApp auto-replies, or Paymob merchant profile text that state 14 days.

## Decisions / assumptions

- Wording: numbers stay in the style already used — words in running policy/email text ("seven days", "سبعة أيام"), digits on the badge ("7-Day Returns", "إرجاع خلال 7 أيام"). Arabic: سبعة أيام (plural, no tanween) replaces أربعة عشر يومًا.
- `LegalDocument.updatedAt` for both rows set to **2026-12-16** so the pages' "last updated" date is honest.
- No schema change. One data migration: `supabase/sql/0113_return_window_7_days.sql`.

## Files likely to change

- `src/lib/merchant/policy.ts`
- `src/lib/i18n/dictionaries/en.ts`, `src/lib/i18n/dictionaries/ar.ts`
- `src/lib/email/order-copy.ts`
- `supabase/seed/directory.json`
- `supabase/sql/0113_return_window_7_days.sql` (new)
- `scripts/merchant-feed.test.ts`
- `src/docs/google-merchant.md`

## Implementation requirements

1. `RETURN_WINDOW_DAYS = 7`; comment "seven days on the policy page".
2. Dictionaries: EN "7-Day Returns"; AR "إرجاع خلال 7 أيام". Update the ⚠ comment (drop the stale "read 7-Day while policy said fourteen" history; keep the "change all together" warning).
3. Delivered email: EN "within seven days", AR "خلال سبعة أيام".
4. Seed JSON: exact string replacement of the 10 sentences.
5. Migration `0113`:
   - updates only slugs `return-exchange` and `terms-conditions`;
   - `replace()` on `sections::text` / `sections_ar::text` (`fourteen days` → `seven days`, `أربعة عشر يومًا` → `سبعة أيام`), cast back to jsonb;
   - sets `"updatedAt" = '2026-12-16'`;
   - a `DO` block **raises an exception (rolls back)** if any `fourteen`/`أربعة عشر` remains in those rows afterwards, or if fewer than 2 rows were touched — so it cannot half-apply;
   - idempotent: a second run changes nothing and still passes.
6. Test + docs: `merchantReturnDays` 7; test title "7 days"; runbook says 7.

## Security requirements

- No auth, payment, pricing or validation logic touched.
- Migration runs against production only with the owner's explicit OK, via `KHEM_MIGRATE_CONFIRM=<host> npm run db:migrate` (reloads the PostgREST cache).
- Before applying, snapshot the two `LegalDocument` rows (`sections`, `sections_ar`, `updatedAt`) to the scratchpad so the change can be reversed exactly.

## Acceptance criteria

- `git grep` for `fourteen|أربعة عشر|14-Day|14 يوم|RETURN_WINDOW_DAYS = 14` in `src/`, `scripts/`, `supabase/seed/` returns nothing.
- Read-only scan of every text/jsonb column of the live DB finds no 14-day return wording.
- PDP (EN + AR, a perfume, a mist, a set) badge and accordion say 7 days.
- `/return-exchange`, `/terms-conditions`, `/ar/...` say seven days in all 5 places each; dated 16 December 2026.
- Product JSON-LD shows `"merchantReturnDays": 7` (Organization + Offer); discovery sets still `MerchantReturnNotPermitted`.
- Delivered email preview says seven days (EN + AR).
- Nothing else in the policy text changed (diff of the migration output = only the number + date).

## Checks to run

- `npx tsc --noEmit`
- `npm run lint`
- All `scripts/*.test.ts` (incl. `merchant-feed.test.ts`)
- `npm run build`
- Repo grep + live DB read-only scan (above)
- Browser pass on local prod build: home, a perfume PDP, a mist PDP, a set PDP, cart, checkout page load, returns, terms (EN + AR), no console errors

## Manual test steps (after implementation)

1. `npm run dev`, open `/perfume/<any>` → trust badge "7-Day Returns"; open "Delivery & returns" → "7-Day Returns. Unworn, sealed items." Repeat on `/ar/perfume/<any>`.
2. Open `/return-exchange` and `/ar/return-exchange` → "seven days" / "سبعة أيام" in Returning a product, the email step, Exchanges, Refunds; date 16 December 2026.
3. Open `/terms-conditions` and `/ar/terms-conditions` → Returns section says seven days.
4. View source on a PDP, search `merchantReturnDays` → `7`.
5. Delivered email: there is no admin preview. I render it locally (EN + AR) to an HTML file in the scratchpad and check "within seven days". In production, the next order you mark Delivered sends the new wording. Use a test order to see it in a real inbox.
6. Deploy to the VPS (`deploy/deploy.sh`), then repeat 2–4 on khemperfumes.com. The deploy builds in a fresh release folder, so it fetches the new policy text. A `pm2 restart` alone would **not** refresh it: the legal pages' Supabase reads are held in Next's fetch cache for the page's 1-day window, and that cache survives restarts and local rebuilds.
7. Merchant Center → Returns → 7 days; run Rich Results Test on one product URL.

## Outcome (2026-12-16)

Implemented as specified on branch `fix/return-window-7-days`.

- **Code:** `RETURN_WINDOW_DAYS = 7`; PDP badge EN "7-Day Returns" / AR "إرجاع خلال 7 أيام"; delivered email "within seven days" / "خلال سبعة أيام"; seed, test and runbook in step.
- **Production DB:** `0113` applied with `npm run db:migrate` (PostgREST reload signalled). Rows were backed up before the run. A dry run in a rolled-back transaction first confirmed that exactly 10 sentences change and only the number moves, that a second run does nothing, and that the result matches the seed. Both documents are dated 2026-12-16.
- **Checks:** `tsc` 0 errors; `eslint` (whole project) 0; all 20 `scripts/*.test.ts` pass (`merchant-feed` 24/24, run with `--conditions=react-server` as its header says); `npm run build` passes.
- **Live DB rescan** (510 text/jsonb columns, read-only): 0 fourteen-day mentions. Repo grep: 0.
- **Local prod build:** 23 routes return 200, EN + AR (PDP perfume/mist/set, returns, terms, home, cart, checkout, editorial, sitemap, llms.txt, Merchant feed). Every page has `merchantReturnDays: 7` and none says fourteen. Returns page: "Last updated December 16, 2026". No console errors on a clean load.
- **Found while testing:** the first local build showed the old text on the policy pages. Next's fetch cache (`.next/cache/fetch-cache`) had kept the earlier Supabase response, and that cache survives rebuilds. Two stale local entries were removed. VPS deploys build in a fresh release folder and are not affected, but the **currently running** production server shows the old policy pages until the deploy (or for up to a day).

Owner, still to do: PR → merge → VPS deploy; Merchant Center Returns → 7 days; update any off-site copy (inserts, auto-replies).
