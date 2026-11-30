# Welcome popup — redesign (the photograph is the card)

Status: **approved 2026-11-30 (style B), implemented** — see "Outcome".

Mock (interactive; **style B · Full photo** is the approved direction; style
A was the first proposal and is not built): https://claude.ai/artifact/WsEdh2SVxV74wwbhSaP7r1
Image prompts (permanent): `src/docs/offer-popup-image-prompts.md` §4B.

## Goal

Redraw the "Enter the World of KHEM" welcome popup as one classic, clear card
in which **the photograph fills the whole card** and the invitation sits on
top of it:

- the eyebrow and heading in the dark space above the bottle;
- the bottle visible in the middle;
- the offer line, the email field, the button, the fine print and "Not now"
  over the dark base.

The popup is site-wide, so the redesign applies to **both home styles**
(Classic and Gallery) and to every editorial and listing page. It stays off
product, set, ritual, bag and checkout pages, as today. User decision
(2026-11-30): style B only, with no style switch and no database change.

## Skills read

- `AGENTS.md` §2–3 (design language, motion); §10 (no auth involvement).
- `node_modules/next/dist/docs/` — `next/image` (`fill`, `sizes`).
- No Clerk, Supabase or AI SDK work: no schema, action or auth change.

## Existing code inspected

- `src/components/marketing/OfferPopup.tsx` (616 lines) — the modal: four open
  gates, snooze storage, focus trap, Escape, scroll lock, honeypot,
  `subscribeForOffer()`, three offer modes, and the success state with its
  code.
- `src/components/marketing/DeferredOverlays.tsx` — loads the popup lazily
  after consent. It is mounted in the `[locale]` layout, so it is on every page.
- `src/lib/marketing.ts` — `mayShowOffer` and the storage record.
- `src/components/admin/MarketingSettingsForm.tsx` — the popup fields
  (eyebrow, heading, paragraph, photograph, description in EN and AR, timing).
- The `offerPopup.*` keys in `src/lib/i18n/dictionaries/{en,ar}.ts`.
- Live content, read from the page payload:
  - eyebrow "KHEM LUXURY HOUSE"
  - heading "Enter the World of KHEM"
  - a paragraph
  - photo `ingeredints-mendesian.jpg`: portrait, 1000×1339, the black
    Mendesian flacon among blue lotus, dark smoke above, a dark reflection
    below. It suits this style as it is.

## Decisions

1. **Only the card's look changes.** These all stay exactly as they are:
   - the four gates, the snooze, the consent wait and the purchase-path
     exclusion;
   - `subscribeForOffer()` and the offer-line logic (percent, amount, points
     or none);
   - the honeypot, the focus trap, Escape, the scroll lock and the storage.
2. **One card, every width.**
   - Laptop: 400px wide, 400:660.
   - Phone: the full width inside a 16px margin, up to 650px tall.
   - If a screen is very short, the card scrolls inside itself.
   - Today's two-column ivory layout goes away.
3. **How the photo sits in the card:**
   - It sits at 9% from the top and is 80% of the card's height
     (`object-cover`, centred).
   - Its top and bottom edges fade out (`mask-image`) into the card's own
     ground, a radial #1c1b1a → #0d0d0d.
   - So any portrait photo works with no hard edge, and the bottle stays in
     the middle band, clear of the heading and the form.
   - Two scrims protect the text: from the top (to 34%) and from the bottom
     (to 46%).
4. **The house paragraph is not shown in the card.** The card has room for the
   heading, the offer and the form, and the paragraph would cover the bottle.
   The paragraph stays editable in the admin, and the admin field's hint says
   it is no longer printed. Nothing is deleted.
5. **New small controls, using the existing logic:**
   - "Not now", a text button under the form. It calls the same `close()`, so
     it records a dismissal.
   - "Copy" beside the welcome code in the success state. It copies to the
     clipboard and shows "Copied"; if the clipboard is refused, the code stays
     selectable.
   - The success button reads "Continue browsing" instead of "Close".
   - New dictionary keys in EN and AR: `notNow`, `copy`, `copied`, `continue`.
6. **Admin hints:**
   - Photograph: "Portrait 2:3. Bottle in the middle third, dark empty space
     above and below. Guide: src/docs/offer-popup-image-prompts.md §4B."
   - Paragraph: "Not shown in the current card."

## Visual interpretation (from the mock, style B)

- **Scrim:** `bg-ink/55` with `backdrop-blur-md`, as today.
- **Card:**
  - a 1px border in `gold-soft/35`, 4px radius, shadow
    `0 30px 80px rgb(0 0 0/.45)`;
  - `ground-obsidian`, so shared tokens read light;
  - `overflow-hidden`.
- **Photo:** `next/image` `fill`, `sizes="(min-width: 640px) 400px, 100vw"`,
  with the alt text from the settings. It settles from scale 1.05 to 1 over
  1.6s, with no motion under reduced motion.
- **Close:** a 40px round button, `ink/40` with a 1px `ivory/25` border and an
  ivory `X` (strokeWidth 1.25), in the top end corner. It mirrors to the top
  left in Arabic.
- **Head** (top, centred):
  - eyebrow: Cinzel 10px, 0.32em, gold-soft (the settings eyebrow, else the
    dictionary's);
  - heading: Cinzel 27px (23px on a phone), ivory, leading 1.15, balanced;
  - a 40px gold-soft rule.
- **Foot** (bottom, centred):
  - offer line: Cinzel 13px, 0.1em, champagne (left out under NONE);
  - email field: 48px tall, `ivory/8` fill with blur, `ivory/30` border,
    centred text, gold-soft focus ring;
  - button: 48px, full width, ivory with ink text; gold-soft on hover;
  - fine print: 10.5px, `ivory/62`;
  - "Not now": a small underlined uppercase text button.
- **Success:**
  - the same photo, with the eyebrow "Welcome" (settings eyebrow untouched),
    the heading and the rule at the top;
  - the body line, plus the code in a dashed gold-soft box with Copy
    (welcome discount only), at the bottom;
  - a full-width "Continue browsing" button.
- **Motion:** the scrim fades in over 400ms; the card rises 24px over 600ms on
  `cubic-bezier(0.16,1,0.3,1)`. No spring. Reduced motion fades only.

## Files likely to change

- `src/components/marketing/OfferPopup.tsx` — the card markup and classes;
  "Not now", Copy and "Continue browsing".
- `src/lib/i18n/dictionaries/en.ts`, `ar.ts` — 4 new `offerPopup` keys.
- `src/components/admin/MarketingSettingsForm.tsx` — the Photograph and
  Paragraph hints.
- `README.md` — already links `src/docs/offer-popup-image-prompts.md`.

## Security requirements

- No new endpoints or actions. Signup still goes through `subscribeForOffer()`
  (server validation, rate limit, honeypot).
- The code is shown only after the server returns it, as today.

## Acceptance criteria

1. The popup is one centred full-photo card on laptop and phone, over both home
   styles and on editorial pages.
2. It still never opens on `/perfume`, `/set`, `/ritual`, `/cart` or
   `/checkout`.
3. Close, "Not now", Escape and a click on the scrim all record a dismissal. It
   does not reopen within the snooze days.
4. On a 375×667 phone and a 1440×800 laptop, the field and the button show
   without scrolling the card, and the bottle is not covered by text.
5. Every offer mode renders correctly (percent, amount, points, none), and the
   success line matches each.
6. Copy puts the code on the clipboard and shows "Copied".
7. Arabic mirrors correctly. Tab stays trapped, and focus returns on close.
8. Reduced motion: fades only.

## Checks to run

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Manual test steps

1. `npm run dev`, then open a private window (no stored dismissal). Answer the
   cookie banner.
2. Wait for the delay (18s), or scroll 25% down `/`. Do this in both styles,
   via `/home-preview/classic` and `/home-preview/editorial` as admin.
3. Check the card on a laptop and in DevTools at 375×667. Tab through it, then
   press Escape.
4. Reload: it must stay closed (snooze). Clear the offer key in
   `localStorage` to see it again.
5. Enter an invalid email to see the error. Do not submit a real address
   against the production database; the success state is checked with the
   mock or a non-production setup.
6. Open `/ar` and check the mirrored layout.
7. Admin → Announcements → Popup: check the new hints.

## Outcome (2026-11-30)

Built as specified. Only the JSX of `OfferPopup.tsx` was replaced, plus a small
`CopyCode` button. The gates, storage, submit, offer line, focus trap and
scroll lock above it are untouched. The success eyebrow is a new dictionary key
(`successEyebrow`) alongside `notNow`, `copy`, `copied` and `continue`.

Verified on localhost with the live settings (benefit currently NONE, so no
offer line is printed):
- 1440×900: the card matches the mock.
- Invalid email: "Please enter a valid email address".
- Tab stays inside the card.
- Escape closes it and writes `outcome: dismissed`, and a reload keeps it
  closed.
- `/ar` at 375×667: the close button is on the left, the card is 16→651px,
  Join ends at 566px, there is no inner scroll and no horizontal scroll.

`lint` and `build` are clean.

Not exercised: the success state and Copy (submitting would write to the
production database; the mock shows it), and a real phone.

### Admin audit (2026-11-30, signed in, production DB, with the user's permission)

The original settings were recorded first: signup benefit NONE, Rewards off,
signup points 100. Every switch was off.

- **WELCOME_DISCOUNT** (the welcome code is KHEM15, 15%):
  - The offer line read "Subscribe and receive 15% off your first order."
  - A real signup to the test admin's `+popup` address showed "Welcome to the
    Circle", the code KHEM15 and Copy, and stored `outcome: subscribed`.
  - Submitting the same address again showed "You are already with us…" with
    the code.
- **REWARD_POINTS:**
  - The admin warned that the popup would promise 100 points while Rewards is
    off, so nothing would be awarded. Good.
  - The popup line read "Create your account and begin with 100 KHEM Points."
  - A signup to `+popup2` succeeded.
- **Restored** to NONE and checked after a reload. Rewards was never switched
  on, so no live orders earned points during the test.
- **Fixed:** Copy did nothing when the clipboard was refused (as in this test
  browser). It now selects the code instead. Not re-run in the browser, because
  that would need the welcome discount switched live again.

**Findings (not changed):**
- In points mode the success line says "Your KHEM Points are already on your
  account", but a popup signup creates no account. The wording was there
  before this change.
- Two test subscribers (`+popup`, `+popup2`) are now in the production
  subscriber list.
