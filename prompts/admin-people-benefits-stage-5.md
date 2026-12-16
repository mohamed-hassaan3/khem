# Stage 5 — Welcome gift page

Part of `prompts/admin-people-and-benefits.md`. Owner: "go" (2026-12-16).

## What changed

One page, `/admin/benefits/welcome` (menu: Benefits → Welcome gift), decides
what a new subscriber or account receives and the popup that promises it.

- `src/actions/admin/welcome-gift.ts` — `saveWelcomeGift`: `requireAdmin()`,
  Zod (`welcomeGiftSchema`), refuses a public or switched-off code, sets
  `"isWelcome"` (the 0030 trigger releases the old holder), saves
  `signupBenefit` / `signupPoints`, saves the popup columns.
- `src/components/admin/WelcomeGiftForm.tsx` — three steps (gift, popup,
  where it goes) + approximate live popup preview, English / Arabic.
- `admin/benefits/welcome/page.tsx` — figures (gift now, popup, given, used),
  warning for public codes named "welcome".

## The old places no longer write these values

- Points form: "Signup benefit" section replaced by a pointer;
  `saveBenefitSettings` ignores `signupBenefit` / `signupPoints`.
- Discount form: "Use as the welcome offer" toggle replaced by a note on the
  welcome code; `createDiscount` / `updateDiscount` ignore `isWelcome`.
- Announcement bar: popup section replaced by a pointer;
  `saveMarketingSettings` saves the bar only (`announcementBarSettingsSchema`).

No checkout, price or eligibility logic changed.

## Tested (2026-12-16)

Page renders live state; saved unchanged → both rows' `updatedAt` moved,
values identical, welcome code still WELCOME20. Pointers visible on Points and
Announcement bar. tsc + lint clean.
