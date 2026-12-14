# Admin notices at the bottom + Profile: Addresses under the account details

Branch: `feat/admin-notices-profile-order` (off `main` @ c6a0e64). Date: 2026-12-14.

## Goal

1. **Account → Profile.** Addresses sits directly under the Account group (photo,
   name, email, phone, password), not after Communication.
2. **Admin.** Every outcome of a save or action — success *and* failure — appears
   where the editor is looking: a notice at the bottom of the screen. Today a
   success is already a bottom toast, but a failure is written inline **above the
   form**, so on a long form (Product, Offer, Hero, Discount…) the editor presses
   Save at the bottom, nothing visible happens, and the reason is off-screen at
   the top.

## Skills read

- `AGENTS.md` (§3 design tokens, §6 boundaries, §12 checklist).
- No Clerk / Supabase / AI SDK change; no skill beyond AGENTS.md is needed.

## Existing code inspected

- `src/app/[locale]/account/profile/page.tsx` — sections in a `lg:grid-cols-2`
  grid: Account (1), Communication (2), Addresses (3), Region (4). On desktop
  Addresses lands under Account only by accident of grid flow; on mobile it is
  third.
- `src/providers/admin-toast-provider.tsx` — success-only toasts, 4 s lifetime,
  rule documented as "successes leave; failures stay (inline)".
- `src/components/admin/AdminToaster.tsx` — bottom-end stack, above the mobile
  bottom bar (`bottom-[calc(5rem+safe-area)]`), `z-1002`, polite live region.
- `src/components/admin/fields.tsx` → `AdminNotice` (inline `<p role="status">`),
  and field-level `error` props that set `aria-invalid`.
- 44 files use `AdminNotice`. Two kinds:
  - **Action results** — `result && !result.ok` / `tone={result.ok ? … }`
    rendered at the top of ~33 forms (ProductForm, CollectionForm, OfferForm,
    HeroForm, DiscountForm, PromotionForm, StockistForm, ArticleForm,
    CategoryForm, IngredientForm, AnnouncementForm, CampaignForm,
    CampaignDispatch, MarketingSettingsForm, RewardSettingsForm,
    HouseSettingsForm, DeliverySettingsForm, MerchPageForm, OilsStoryForm,
    ProductStoryEditor, ProductImageEditor, ScentProfileEditor,
    IngredientProductsPanel, ContentRowsEditor, SocialProfilesEditor,
    ContactChannelsEditor, NavigationEditor, SectionCopyFields, OrderForm,
    TargetForm, ExpenseForm, RecurringExpenseForm, ExpenseCategoryEditor,
    PointsAdjuster, CreditAdjustForm, DiscountGrantForm, InviteCustomerForm,
    DiscoveryCreditToggle, GiftingSettings).
  - **Standing guidance** — conditions shown next to the control they concern
    ("Rewards is switched off above", "That time does not exist in Cairo",
    "no collections yet", "settings row could not be read"). These are not
    events and must stay inline only.
- 12 row-level controls report failures as small red text beside the button and
  raise no toast at all: StatusToggle, InventoryEditor, OrderStatusControl,
  PaymobRefundButton, DeleteCollectionButton, DeleteCategoryButton,
  ExpenseStatusControl, StockistPublishToggle, NewArrivalForm,
  CampaignAudienceList, home/HomeStylePicker, home/HomeSectionsList.

## Decisions

- **Failures also go to the bottom, and they stay.** An error toast does not time
  out; it leaves when dismissed, when the same form is submitted again, or when
  that form next succeeds. (The old rule's worry — a failure that vanishes after
  4 s — is answered by making it persistent, not by hiding it at the top.)
- **The inline notice stays too.** It is the record beside the form; the toast is
  the alert in view. Field errors stay under their fields.
- **"Show" on every error toast.** Scrolls smoothly to the first
  `[aria-invalid="true"]` field in that form (and focuses it), or to the inline
  notice when no field is marked. This is what turns "Save failed" into "here".
- **Successes unchanged** (4 s, bottom). The 12 row-level controls gain the same
  bottom toast on failure; a success toast is added only where the server action
  already returns a message and the row gives no visible confirmation today.
- **Opt-in, not automatic.** `AdminNotice` itself does not toast — standing
  guidance must not pop up on page load. Action results switch to a new
  `<AdminResultNotice result={result} />`, which renders the same inline notice
  and raises the toast once per new result object.
- **No dependency** (no sonner); extend the existing provider.
- Position stays bottom-end on desktop, full-width-minus-gutter above the bottom
  bar on mobile — "in front of me" without covering the header controls.

## Files likely to change

- `src/providers/admin-toast-provider.tsx` — `tone: "success" | "error"`,
  `toastError(message, { key, target })`, `clear(key)`; errors persistent; stack
  capped at 3 (oldest success goes first).
- `src/components/admin/AdminToaster.tsx` — error styling (danger border-start,
  `CircleAlert` icon, `role="alert"` assertive region for errors, polite for
  successes), "Show" button, dismiss.
- `src/components/admin/fields.tsx` — `AdminResultNotice`.
- The ~39 action-result sites listed above — swap to `AdminResultNotice` (or,
  where the error is held in a plain string, call `toastError` beside
  `setError`).
- The 12 row-level controls — `toastError(outcome.message)` on failure.
- `src/app/[locale]/account/profile/page.tsx` — two columns on `lg`
  (Account + Addresses | Communication + Region); mobile order Account,
  Addresses, Communication, Region. `rise()` indices follow the new order.

## Implementation requirements

- Strict TS, no `any`; client-only code stays in `"use client"` files.
- No change to any server action, validation, pricing, payment or auth logic —
  only how their returned outcome is displayed.
- Error toast keyed per form (`key`), so a second failed attempt replaces the
  first instead of stacking duplicates; a success from the same form clears it.
- "Show": `scrollIntoView({ block: "center", behavior })` honouring
  `prefers-reduced-motion`, then `focus({ preventScroll: true })`.
- Motion: fade + 8 px rise, `ease-luxury-bezier`, no bounce; none under reduced
  motion.
- Styling from existing tokens: `bg-ivory`, `border-danger/40`, `text-danger`,
  `shadow-3`, 12 px body, Lucide `strokeWidth 1.5`. RTL via logical properties.
- Toaster stays inside `AdminShell` only (storefront untouched).

## Security requirements

- Messages are rendered as text (no HTML). Nothing new reaches the server.

## Acceptance criteria

- Product edit: clear the name, scroll to the bottom, Save → a red notice appears
  bottom-end, stays until dismissed; "Show" scrolls to and focuses the name field;
  the inline notice at the top still shows. Fixing and saving clears it and shows
  the success toast.
- Standing guidance (e.g. Rewards off) shows inline only, no toast on load.
- A row-level failure (e.g. inventory quantity rejected) raises a bottom toast.
- Mobile 390 px: toast sits above the bottom bar, does not cover it or the header.
- Profile: mobile order Account → Addresses → Communication → Region; desktop
  left column Account + Addresses, right column Communication + Region; EN + AR.

## Checks to run

`npx tsc --noEmit`, `npx eslint` on changed files,
`npx tsx --conditions=react-server --test scripts/*.test.ts`, `npx next build`.

## Manual test steps (after implementation)

1. `npm run dev`, sign in as the local test admin.
2. Admin → Products → open any product → empty the Name → scroll to the bottom →
   Save. Expect the red bottom notice; press **Show**; fix the name; Save; expect
   the red notice gone and "Saved" bottom.
3. Admin → Settings → Rewards: switch Rewards off with a points signup benefit —
   inline warning only, no toast.
4. Admin → Inventory: enter `-1` and apply — bottom red notice.
5. Narrow the window to phone width and repeat step 2.
6. `/account/profile` (and `/ar/account/profile`) at phone and desktop widths —
   Addresses directly under the Account group.

## Outcome (2026-12-14)

- Provider: `toastError(message, { key, target })` + `clear(key)`; errors persist,
  stack capped at 3 (successes drop first). Toaster: two live regions
  (assertive errors nearest the edge, polite successes), red edge + icon,
  **Show** → first `[aria-invalid="true"]` in the form/row, focused, centred.
- `fields.tsx`: `AdminResultNotice` (inline notice + toast, keyed on the
  message so inline-built results cannot loop) used by every action-result site;
  `AdminFailureToast` (no visible output) added beside the 12 row controls'
  inline errors. `CampaignAudienceList` now raises failures as errors (it used to
  show them in a success toast). Standing guidance notices are unchanged.
- Profile: two columns on `lg` (Account + Addresses | Communication + Region);
  phone order Account → Addresses → Communication → Region; RTL mirrors.
- Verified in the browser: inventory error raises the red notice bottom-end
  (desktop) and above the bottom bar (390 px); **Show** scrolls and focuses the
  field; Profile order at both widths, EN + AR.
- Not exercised live: a server-side form failure (the permission check rightly
  blocks submitting forms against the production DB from localhost). It runs
  the same `toastError` path as the verified one.
- Checks: tsc, eslint (changed files), 139/139 unit tests, `next build`.
