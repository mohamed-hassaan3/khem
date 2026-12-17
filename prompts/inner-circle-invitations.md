# Inner Circle invitations

## Goal

Grow the Inner Circle by **asking at good moments**, always as a clear,
one-tap opt-in (never pre-ticked, never automatic):

1. **Sign-up** — warmer wording on the existing (unticked) checkbox.
2. **Order confirmed** — a small invitation for a signed-in customer who is not
   in yet.
3. **Account overview** — the same invitation, quietly, until they join.

## Skills read

`AGENTS.md` §1–3, §10.2 (identity on the server; public pages read
`useKhemSession()`), §12; `.agents/skills/clerk` (Clerk stays the consent
source of truth).

## Existing code inspected

- `src/components/auth/SignUpForm.tsx` — `marketingOptIn` checkbox (unticked),
  copy in `dict.auth.marketing`.
- `src/actions/preferences.ts` `setMarketingPreference()` — Clerk
  `unsafeMetadata` → `set_marketing_opt_in()` mirror → `subscribe()` to the
  list. Subscribes with locale "en" today.
- `src/services/notifications.ts` `marketingOptInForUser()`.
- `src/app/[locale]/checkout/confirmed/page.tsx` + `OrderCelebration.tsx`
  (`force-dynamic`, already reads the user id).
- `src/app/[locale]/account/page.tsx` (already reads `marketingOptIn`).

## Decisions

- One client component, `InnerCircleInvite`, calling the **existing**
  `setMarketingPreference({ marketingOptIn: true })` — the same path as the
  switch on Preferences, so Clerk, the mirror and the list stay in step.
- The action now takes an optional `locale`, so a customer joining from the
  Arabic site joins the Arabic list (it was always "en").
- Shown only to signed-in customers whose `marketingOptIn` is false; guests
  are not shown it (they already see the create-account button).
- After joining: "You are in the Inner Circle." and the card stays as a quiet
  confirmation until the page is left. No popup, no code promised.
- Copy EN + AR, `arabic-content-rules` («العطور الجديدة»).

## Files

- `src/components/account/InnerCircleInvite.tsx` (new)
- `src/actions/preferences.ts`, `src/schemas/preferences.ts` (optional locale)
- `src/app/[locale]/checkout/confirmed/page.tsx`, `OrderCelebration.tsx`
- `src/app/[locale]/account/page.tsx`
- `src/lib/i18n/dictionaries/{en,ar}.ts` (`innerCircle` block, sign-up copy)

## Security

- Identity from the session only (the action already uses `getViewer()`).
- The component sends one boolean and a locale; Zod validates both.

## Acceptance

- A signed-in customer not in the Inner Circle sees the invitation on the
  order-confirmed page and the account overview; one tap joins; Preferences
  then shows the switch on; the invitation is gone on the next visit.
- A customer already in, or a guest, never sees it.
- EN + AR; `tsc`, ESLint, `next build` pass.

## Manual test

1. Sign in with a customer whose news & offers is **off** → `/account`: the
   invitation shows. Tap Join → "You are in the Inner Circle."
2. `/account/profile#preferences` → the switch is on. Back to `/account` → no
   invitation.
3. Switch it off again; place a test order → the confirmed page shows the
   invitation.
4. `/sign-up` → the checkbox reads "Join the Inner Circle".

---

## Outcome (2026-12-17)

Built as specified, on the same branch as the privilege reminder.

- `InnerCircleInvite` calls the existing `setMarketingPreference()`, which now
  takes an optional `locale`.
- **Account overview:** the invitation appears between Recent activity and At
  a glance, only when `marketingOptIn` is false.
- **Order confirmed:** the compact invitation appears above the way onward,
  for signed-in customers who have not joined. Guests don't see it.
- **Sign-up checkbox:** now reads "Join the Inner Circle" / «انضم إلى الدائرة
  الخاصة».

**Checked**

- `tsc` and ESLint pass.
- Signed in as the test admin on localhost: `/account` and `/ar/account` show
  the invitation and match the account design.
- Join was **not** tapped, because it would add the admin address to the live
  Inner Circle list.

**Note on the dev server.** While testing, every page returned 500 because
`.next/dev/prerender-manifest.json` had been written twice at once (a
duplicated tail). The tail was trimmed back to valid JSON and the site
recovered. Do not run `next build` in the same folder while `next dev` is
running: both write `.next`.
