# "Your privilege ends soon" — one reminder before a code expires

## Goal

A customer holding an **unused, personal code** — the welcome code or a private
code from the Desk — gets **one** letter **3 days before it expires**: the code,
what it is worth, the exact day it ends, two bottles to begin with, and a button.
Designed in the mockup ("Your privilege ends soon"), built with the redesign's
blocks.

## Skills read

- `AGENTS.md` §1–2, §5, §8–9, §12; `.agents/skills/supabase` (RLS, verify with a
  query). Same cron and claim pattern as `payment-reminders` and `bag-reminders`.

## Existing code inspected

- `supabase/sql/0028_discounts.sql`: `discount_grants` (`email`, `clerkUserId`,
  `issuedAt`, `expiresAt`, `usedAt`) → `discounts` (`code`, `kind`, `value`,
  `isActive`, `endsAt`, `minimumOrderInCents`, `appliesTo`, `requiresGrant`).
- `src/lib/email/private-code-mail.ts` `privateCodeWorth()` — what a code is
  worth, in a line, EN + AR.
- `src/app/api/cron/bag-reminders/route.ts`, `0115`/`0117`: the proposer/claim
  pattern and the "has not said no" rule (`email_suppressions`, an
  UNSUBSCRIBED `NewsletterSubscriber`).
- `src/lib/email/blocks.ts`, `banners.ts`, `welcome-copy.ts`
  (`ACCOUNT_LETTER_EXTRAS.picks`).

## Decisions

1. **Which codes.** Grants (`discount_grants`) only — personal codes. Not
   public codes typed from a campaign. Skipped when: used (`usedAt`), the
   discount is inactive, or no end date applies.
2. **When it ends.** The earlier of `grant.expiresAt` and `discount.endsAt`.
   The letter goes when that moment is **between 48 and 72 hours away** —
   "ends in 3 days" — run hourly at :45, so it arrives about 3 days before.
   A code that already has less than 48 hours left when this ships is not
   written to.
3. **Once per grant.** A new column `discount_grants."expiryReminderSentAt"`,
   claimed before the send (`mark_grant_expiry_reminded`), as every reminder.
4. **Who.** Anyone holding the grant **who has not said no**: not in
   `email_suppressions`, no UNSUBSCRIBED Inner Circle row for that address —
   the owner's rule for reminders (0117). Marketing letter: campaign sender
   (`campaignFromAddress()`), `List-Unsubscribe`, an unsubscribe link in the
   footer. The link uses a token on the grant row (new column
   `"unsubscribeToken"`), and `unsubscribeByToken()` learns a fourth kind.
5. **Language.** The address's Inner Circle row, else its latest order, else
   English.
6. **The letter.** No banner (quiet, like every reminder). Eyebrow "A gentle
   reminder"; headline "Your privilege ends on {weekday}."; one line naming
   the exact day and time it closes (Cairo); the code block (code, worth,
   terms); "Two to begin with" (the welcome letter's picks); button "Use my
   privilege" → `/collections`; footer: why it came + unsubscribe. EN + AR.
   No countdown, no "last chance" language.
7. **Admin.** Nothing to set. The letter appears in `npm run email:preview`.

## Files likely to change

- `supabase/sql/0120_privilege_reminders.sql` — two columns on
  `discount_grants`, `grants_awaiting_expiry_reminder()`,
  `mark_grant_expiry_reminded()`, `grant_expiry_recipient()`,
  `unsubscribe_by_grant_token()`, `notify pgrst`.
- `src/services/privilege-reminders.ts`.
- `src/lib/email/privilege-reminder-mail.ts` — copy, builder, sender.
- `src/app/api/cron/privilege-reminders/route.ts`.
- `src/services/newsletter.ts` — fourth unsubscribe kind.
- `deploy/cron/khem.crontab`, `deploy/cron/khem-cron.sh`, `src/docs/hostinger-vps.md`.
- `scripts/email-preview.ts` — the new letter.

## Security

- Cron: bearer `CRON_SECRET`, constant-time, fail closed; `MAX_PER_RUN = 40`.
- Functions `security definer`, revoked from `public, anon, authenticated`.
- The unsubscribe token is random per grant; a wrong token tells a prober
  nothing.
- The code itself is printed only to the address it was granted to.

## Acceptance criteria

- An unused grant ending in 48–72 h gets exactly one letter; a second run sends
  nothing; a used, expired, inactive or opted-out grant gets none.
- EN and AR render correctly, under 90 KB, matching the mockup.
- Its unsubscribe link suppresses the address.
- `tsc`, ESLint, `next build` pass.

## Checks to run

```
npx tsc --noEmit
npm run lint
npm run email:preview
npm run build
```

## Manual test steps

1. `npm run email:preview` → open `privilege-ending-en.html` / `-ar.html`.
2. After 0120 is applied: in Admin, give yourself a private code expiring in
   **3 days** (People → a customer → Give a code, or your own address).
3. On the server: `/srv/khem/current/deploy/cron/khem-cron.sh privilege-reminders`
   → `"sent":1`; run again → `"sent":0`.
4. Open the letter: code, worth, the right end day; the button opens the shop.
5. Click Unsubscribe → confirmed page; give another code → no reminder.

---

## Outcome (2026-12-17)

Built on `feat/privilege-reminder`, which builds on `fix/email-colours-borders`.
Migration **0120** (`0120_privilege_reminders.sql`). **Not applied yet.**

**Files**

- `supabase/sql/0120_privilege_reminders.sql` adds two columns on
  `discount_grants` and these functions:
  - `grant_expiry_eligible()`, shared by the proposer and the claim. It also
    excludes fully redeemed codes and codes that have not started yet.
  - `grants_awaiting_expiry_reminder()`
  - `mark_grant_expiry_reminded()`
  - `grant_expiry_recipient()`
  - `unsubscribe_by_grant_token()`
- `src/services/privilege-reminders.ts`
- `src/lib/email/privilege-reminder-mail.ts`: copy (EN + AR), builder and
  sender. It uses the campaign sender, `List-Unsubscribe`, and the grant's own
  unsubscribe link.
- `src/app/api/cron/privilege-reminders/route.ts`, run hourly at :45.
- `src/services/newsletter.ts`: the fourth unsubscribe kind.
- Crontab, wrapper, runbook, `email:preview`.

**Decisions made while building**

- The headline names the weekday, and the intro gives the exact date and time
  in Cairo time. Dates are wrapped in `noDetect()`.
- The code block shows the code, its worth (`privateCodeWorth()`, the same
  sentence as the private-code letter) and how to use it.
- "Two to begin with" reuses the welcome letter's two picks.
- Fixed a related bug: in Arabic, the two picks now keep the gap between them.

**Checked**

- `tsc` and ESLint pass.
- The preview renders EN and AR at 14–15 KB, and the screenshots match the
  house design.

**Renumbered to 0120 (2026-12-17).** `feat/collections-flow` had already applied
its own `0119_collection_flow_style.sql` to production. That file is copied
byte for byte into this branch, so the migration history stays a contiguous
prefix. The copies are identical, so merging either branch first is clean.
