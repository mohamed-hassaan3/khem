# Stage 4 — Give a code

Part of `prompts/admin-people-and-benefits.md`. Owner: "go", with an optional
personal note in the letter (2026-12-15).

## What it does

Give a **private** code to one person, a group (any People filter / search,
up to 50), or pasted addresses — and, by default, send each of them the house
letter in their own language. "Don't email" is there for codes the Desk hands
over itself.

## Files

- `src/lib/email/private-code-mail.ts` — bilingual letter (same shell,
  signature and privilege block as the welcome letter); optional note printed
  above the code, escaped, `dir="auto"`, rule on the reading side.
- `src/lib/email/send-welcome-mail.ts` — `sendPrivateCodeMail` (same envelope).
- `src/schemas/discounts.ts` — `giveCodeSchema`, `GIVE_CODE_MAX = 50`; names
  the invalid address.
- `src/actions/admin/discounts.ts` — `giveDiscountCode`: `requireAdmin()`,
  Zod, refuses public codes, grants through `issue_discount_grant()` (rules
  unchanged), skips the letter for `email_suppressions` addresses, 350 ms
  between letters, logs counts only.
- `src/components/admin/GiveCodeForm.tsx` — code, people, days, letter on/off,
  note (400), preview EN/AR.
- `admin/customers/give/page.tsx` — `?person=<id>` or `?filter=&q=`.
- `admin/customers/give/preview/route.ts` — admin-only letter preview (404
  otherwise), sends nothing.
- Entry points: person page "Give a code", People list "Give a code to these
  N", a code's own page (replaces the old single-address form).

## Tested (2026-12-15)

- Previews EN + AR rendered; Arabic note rule on the right.
- Gave WELCOME20 to the test admin with "Don't email" → grant created →
  revoked by id. Real grants untouched (3).
- Invalid address refused with its name; nothing given.
- No real letter has been sent yet — needs the owner's OK.

## Owner reminder (from Stage 0)

Send baskotaana2233@gmail.com, ramyterbo220@gmail.com and
acevedoivan@hotmail.com the WELCOME20 letter (they already hold it; the action
re-sends without a duplicate grant).
