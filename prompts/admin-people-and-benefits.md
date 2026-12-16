# Admin redesign — People & Benefits

Design record and staged implementation prompt. Visual mockups and flows:
the "KHEM Desk — People & Benefits" artifact (link in the chat that produced
this file). **Nothing here is implemented yet; each stage needs approval.**

## Goal

Make the Desk's handling of people and price reductions understandable by any
new staff member:

- **One person = one row** (customers, walk-ins, account holders, newsletter
  subscribers, invited people), with one profile that shows and does everything.
- **One word per idea**: "Invite" = invite to open an account only; "Give a
  code" replaces "grant / by invitation"; "Bundles" replaces the mislabelled
  "Welcome offers".
- **One place per decision**: the welcome gift on one page; the "can these
  combine" switches in one matrix; all five benefits in one menu group.

## Skills read

- `node_modules/next/dist/docs/` — App Router, server/client boundaries (to be
  re-read per stage before coding).
- `.agents/skills/supabase` — needed for Stage 2 (view) and Stage 6 (audience
  query); migrations + PostgREST reload.
- `.agents/skills/clerk` — Stage 2/3 only where invitation state is read
  (`listInvitations`, already exists).
- `ai-sdk` not relevant.

## Existing code inspected

- Nav: `src/components/admin/admin-nav.ts`
- People: `app/[locale]/admin/customers/page.tsx`, `customers/[id]/page.tsx`,
  `customers/invitations/page.tsx`, `newsletter/page.tsx`,
  `services/admin/customers.ts`, `services/admin/newsletter.ts`,
  `actions/admin/invitations.ts`, `supabase/sql/0024_customers.sql`,
  `0025_newsletter.sql`, `0032_customer_notifications.sql`, `0103_…`.
- Benefits: `discounts/*`, `promotions/*`, `offers/*`, `rewards/page.tsx`,
  `credits/*`, `announcements/page.tsx`, `components/admin/DiscountForm.tsx`,
  `DiscountGrantForm.tsx`, `RewardSettingsForm.tsx`, `MarketingSettingsForm.tsx`,
  `actions/admin/discounts.ts` (`issueDiscountGrant` — writes a grant, sends no
  email), `actions/admin/offers.ts`, `types/benefits.ts`,
  `supabase/sql/0061_benefit_resolution.sql` (the ladder + stacking switches).
- Welcome: `services/welcome.ts`, `actions/marketing.ts` (popup signup writes a
  grant for the `isWelcome` code).
- Campaigns: `prompts/campaign-customers-audience.md`, `0036`, `0055`.

## Findings (evidence, live DB read 2026-12-15, counts only)

1. Customers / Subscribers / Invitations are three screens in two menu groups;
   7 of 13 subscribers are customers (6 registered); 0 of 13 subscriber rows
   have `clerkUserId`.
2. Two consent stores: `User.marketingOptIn` (account box) vs
   `NewsletterSubscriber` (popup/home form). Customers reads only the first →
   "Subscribed" badge shows on 0 rows although 6 registered customers are on
   the list.
3. "Invite" means account invitation (Clerk letter) **and** discount grant (no
   letter). 7 grants, 1 used.
4. Nav "Welcome offers — the sign-up gift" points at `/admin/offers`, which is
   Buy-X-get-Y bundles. The real welcome gift = `discounts."isWelcome"`.
5. Welcome gift configured in four places: Points → Signup benefit; Discount
   form → "Use as the welcome offer"; Announcement bar → popup copy/photo;
   welcome letter (code only). Public `WELCOME15` coexists with private
   `WELCOME20` (welcome).
6. Stacking switches live in three forms: promotion `stacksWithCodes`, offer
   `stacksWithCodes`/`stacksWithCredit`, `BenefitSetting.pointsStackWith*`;
   credit+coupon is a fixed rule (0027).
7. Points/Credits under Sell→Loyalty; codes/sales/bundles under Marketing.
8. Customer profile: no codes held, no newsletter list status, no invitation
   status, no campaign history; only action = Adjust points.
9. Points page: 19-field form above balances even with the programme off.
10. Customer list: no filters for subscribed / holds a code / never ordered /
    invited; "Joined" means different events for different rows.

## Decisions (user, 2026-12-15)

- D1 **Yes** — newsletter-only people appear in People ("Newsletter only").
- D2 **Yes** — "Give a code" emails by default, with "Don't email".
- D3 **Show both consent sources now**; merging is a separate later task.
- D4 **Delete `WELCOME15`** and **delete all 5 campaigns** (all test). Start
  the marketing side from a clean slate.
- D5 **Online only.** Remove everything counter / in-store from products,
  stock and finance. The Desk becomes an online shop's back office.
- D6 **Two more design passes**: Catalogue (products, collections, categories,
  scent families, stock) and Website & settings (home, story pages, menu,
  announcement bar, stockists, settings) — each audited and redesigned from
  scratch the same way as this one, design page first, then build.
- D7 After the build: full audit and test of every feature as admin and as a
  shopper.
- Consent stays customer-owned: the Desk still never subscribes anybody.
- No change to `place_order()`, `resolve_discount()`, prices, payments, or
  checkout validation in any stage.
- All existing URLs keep working (same routes; new pages are additions).

## Information architecture

```
Today
Sell        Orders
People      People  [Everyone · Invitations · Newsletter list]
Benefits    Overview (new) · Welcome gift (new) · Sale prices · Bundles ·
            Codes [Public · Private] · Loyalty [Points · Discovery credits]
Marketing   Email campaigns · Announcement bar (bar only)
Catalogue / Website / Money & reports / Settings — unchanged
```

URL map: `/admin/customers` (People), `/admin/customers/invitations`,
`/admin/newsletter` (tab under People), `/admin/offers` (Bundles),
`/admin/discounts` (Codes, `?tab=private`), `/admin/rewards`, `/admin/credits`
(Loyalty), new `/admin/benefits`, `/admin/benefits/welcome`.

## Stage order (approved list, each stage still confirmed before it starts)

| # | Stage | Kind |
|---|---|---|
| 0 | Clean slate: delete `WELCOME15`, delete the 5 test campaigns | Live data |
| 1 | Words and menu (incl. Catalogue / Website split) | UI only |
| 2 | Online only: remove counter from orders, stock, finance, People labels | Code + data |
| 3 | People list + profile | View + UI |
| 4 | Give a code (+ email) | Action + email |
| 5 | Welcome gift page | UI over data |
| 6 | Benefits overview + Loyalty | UI over data |
| 7 | Campaign audience from People | Query + UI |
| 8 | Catalogue: audit + design page → approve → build | Design, then build |
| 9 | Website & settings: audit + design page → approve → build | Design, then build |
| 10 | Full audit and test: admin + shopper, EN/AR, phone/desktop | Test + fixes |

**Stage 0 — Clean slate (live DB, explicit go required)**
- Delete `discounts` row `WELCOME15` via the existing `deleteDiscount` path
  (cascades its restrictions/grants/redemption rows; orders keep their
  `discountCode` snapshot). It has redemption rows — accepted, it was test.
- Delete the 5 `campaigns` rows (all SENT, test); cascades sends/recipients.
  Unsubscribe tokens of sent letters keep working (subscriber tokens live on
  the subscriber row).
- Not touched unless asked: subscribers, grants of `WELCOME20`, orders.

**Stage 2 — Online only**
Today: `OrderChannel = "ONLINE" | "OFFLINE"`; stock has an online count and an
offline shelf (`schemas/db/catalog.ts`, `lib/inventory.ts`,
`lib/admin/stock-movement.ts`, `InventoryEditor`, inventory history);
`/admin/orders/new` is "for a sale taken at the counter or over the phone";
finance/sales/analytics split by channel. Live: all 41 orders are ONLINE.
- Remove the offline stock pool and its UI; one stock number per product.
- Remove channel filters/splits from Orders, Sales, Finance, Analytics, Today.
- "Walk-in" → **"Guest"** (bought without an account) everywhere.
- Manual order form: **decision needed** — remove, or keep as "Phone / WhatsApp
  order" (online stock, paid by link or on delivery).
- Migration to drop/retire offline columns only after the code no longer reads
  them; `place_order()` stock lines checked, not reshaped.

**Stage 4 reminder (owner asked, 2026-12-15):** when "Give a code" can send
the letter, send it to baskotaana2233@gmail.com, ramyterbo220@gmail.com and
acevedoivan@hotmail.com: "your welcome gift is now WELCOME20". They held
WELCOME15 (deleted in Stage 0) and were given WELCOME20 on 2026-12-15 without
an email. **Remind the owner at Stage 4.**

**Stage 1 — Words and menu (UI only)**
- `src/components/admin/admin-nav.ts` (groups, labels, descriptions, keywords,
  tabs: newsletter under People; rewards/credits under Benefits).
- Page headers: `offers/page.tsx` ("Bundles"), `discounts/*` ("Codes",
  "Private code", "People who can use it", "Give to people"),
  `DiscountForm.tsx` ("By invitation only" → "Private: only people it is given
  to"), `DiscountGrantForm.tsx` copy, `promotions/page.tsx` description
  (remove "welcome offer live under Discounts").
- Jump-search keywords keep old words (welcome offers, grant, subscribers).

**Stage 2 — People list + profile**
- Migration: read-only view (e.g. `people_directory`) = `customer_directory`
  ∪ newsletter-only addresses, keyed on lower(email), exposing account state,
  newsletter status (either source), source, locale, last activity
  (kind + at), codes-held count. Extend or add a `people_summary(sort, search,
  filter, offset, limit)` RPC so filters page in SQL. `notify pgrst`.
- `services/admin/customers.ts` (+ types), `customers/page.tsx` (filters,
  columns, Invite action), `customers/[id]/page.tsx` (tabs: Overview, Orders,
  Perks, Messages; action bar), invitation state from `listInvitations()`
  matched by email, delivery issues (exists), campaign sends by email.
- Profile actions reuse existing actions only: `inviteCustomer`,
  `adjustPoints`, `issueDiscountGrant` (Stage 3), "Record an order" links to
  `/admin/orders/new?email=`.

**Stage 3 — Give a code**
- `components/admin/GiveCodeDialog.tsx` (new, client), used on profile, code
  page, and People bulk selection.
- `actions/admin/discounts.ts`: new `giveDiscountCode` wrapping
  `issue_discount_grant` per address (max N per call, `requireAdmin()` first,
  Zod), optional letter via Resend; never logs addresses.
- `emails/` new bilingual template "A private code for you".
- Grants table: add "Told by email" only if a column is approved
  (otherwise omit the column).

**Stage 4 — Welcome gift page**
- New `app/[locale]/admin/benefits/welcome/page.tsx` combining: signup benefit
  (`saveBenefitSettings` — needs a narrow action that saves only
  `signupBenefit`/`signupPoints`, or reuse the full one with current values),
  welcome code choice (`updateDiscount` isWelcome), popup copy/photo
  (`saveMarketingSettings` popup fields), live popup preview, warnings
  (points off, public welcome-like codes). Remove the duplicate controls from
  Points/Discount/Announcement forms, replacing each with a link.
- `revalidateMarketing()` / `revalidateOffers()` as the source actions do.

**Stage 5 — Benefits overview + Loyalty**
- New `app/[locale]/admin/benefits/page.tsx`: status cards (counts from
  existing services) and the combine matrix; matrix cells call existing
  actions (`updatePromotion`/`updateOffer` per row are per-campaign, so the
  matrix shows them as "set per sale/bundle → open" and edits only the global
  points switches inline).
- `rewards/page.tsx`: summary sentence + figures + balances first; the form
  behind "Edit rules" (same single form, same single save).

**Stage 6 — Campaign audience**
- `CampaignDispatch.tsx`, `actions/admin/campaigns.ts`,
  `campaign_audience()` SQL: audience choices as in mockup G, deduped by email,
  suppressions/bounces excluded. Consent rule for marketing letters unchanged
  (customers-without-consent rule as already decided in
  `prompts/campaign-customers-audience.md`).

## Implementation requirements

- Server Components by default; client only for dialogs/forms.
- Every new admin action: `requireAdmin()` first statement, Zod parse,
  `AdminActionResult`, revalidate the affected paths, no PII in logs.
- Reuse `AdminTable`, `FilterChips`, `AdminSearch`, `fields.tsx`,
  `AdminResultNotice`/toast patterns, Desk tokens (`ground`, `stone`, gold).
- Empty / loading / error states on every new list and panel.
- EN + AR copy where customer-facing (letters, popup).

## Security requirements

- Admin pages and actions behind `requireAdmin()`; 404 on failure.
- New view/RPC granted to the service role only (same as `customer_directory`).
- Bulk "Give a code" capped and rate-limited; addresses validated server-side.
- Consent is never written by the Desk.

## Acceptance criteria

- A person who is a customer and a subscriber appears once, with correct
  newsletter status from either source.
- No screen uses "invite" for codes; `/admin/offers` reads "Bundles".
- The welcome gift can be changed entirely from one page.
- Every existing URL still renders.
- `tsc`, `eslint`, and the build pass; EN/AR and phone widths checked.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm run build`; migrations only with
`KHEM_MIGRATE_CONFIRM=<host> npm run db:migrate` after approval (prod DB).

## Manual test steps (per stage, after implementation)

1. Sign in as the test admin; open `/admin`. Menu shows People and Benefits
   groups; "Welcome offers" no longer exists; `/admin/offers` titled Bundles.
2. `/admin/customers`: filter "On newsletter" → count equals subscribed count;
   a registered subscriber shows the On-list badge; "Newsletter only" lists
   subscribers without orders/accounts.
3. Open a walk-in → Invite to open an account → Invitations tab shows it.
4. Open a person → Give a code → choose a private code, "Don't email" (no
   letter is sent in testing) → Perks tab lists it; code page lists the person.
5. `/admin/benefits/welcome`: switch gift to Points with Points off → warning
   shown before save; switch back; popup preview updates live.
6. `/admin/benefits`: cards reflect live state; matrix reflects saved switches.
7. Arabic: repeat 1–2 under `/ar/admin`.
