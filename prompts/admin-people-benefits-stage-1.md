# Stage 1 — Words and menu

Part of `prompts/admin-people-and-benefits.md`. Approved by the owner ("go",
2026-12-15). UI wording and navigation only: no data, no actions' behaviour,
no URL changes.

## Goal

Every label on the Desk uses the agreed vocabulary, and the menu groups the
work the way the design page shows.

## Changes

1. `src/components/admin/admin-nav.ts` — groups, in order:
   Today · **Sell** (Orders) · **People** (People: tabs Everyone, Invitations,
   Newsletter list) · **Benefits** (Sale prices, Bundles, Codes, Loyalty: tabs
   Points, Discovery credits) · **Marketing** (Email campaigns, Announcement
   bar) · **Catalogue** · **Website** · **Money & reports** · Settings.
   Old words stay in `keywords` so jump search still finds them (subscribers,
   welcome offers, discount codes, grant, promotions, offers, customers).
   Overview and Welcome gift entries are **not** added until their pages exist
   (Stages 5–6).
2. Page titles / descriptions: Customers → **People**; Subscribers →
   **Newsletter list**; Welcome offers → **Bundles**; Discount codes →
   **Codes**; back links "All people", "All codes".
3. Private codes: "By invitation" → **Private**; "Grants" → **People who can
   use it**; "Issue invitation" → **Give the code**; "Withdraw" stays; action
   messages say "given / taken back" instead of "invitation issued /
   withdrawn". DiscountForm toggle "By invitation only" → **Private code**.
4. Account invitations: "Invite someone" → **Invite to open an account**.
5. Cross-references fixed: "under Discounts" → "under Benefits → Codes".
6. Not in this stage: "Walk-in" → "Guest" (Stage 2), merged People list
   (Stage 3).

## Checks

`npx tsc --noEmit`, `npm run lint`; signed-in walk through every renamed page
at desktop and phone width; jump search finds old words.

## Manual test

1. `/admin` → menu shows Sell, People, Benefits, Marketing, Catalogue, Website,
   Money & reports.
2. People → tabs Everyone / Invitations / Newsletter list all open
   (`/admin/customers`, `/admin/customers/invitations`, `/admin/newsletter`).
3. Benefits → Bundles opens `/admin/offers` titled Bundles; Codes opens
   `/admin/discounts` titled Codes; WELCOME20 shows "Private" and "People who
   can use it".
4. ⌘K, type "subscribers" / "welcome offers" / "discount" → finds the new
   entries.
