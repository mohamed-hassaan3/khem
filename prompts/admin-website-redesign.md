# Admin redesign — Stage 9: Website & settings

Design page (owner-facing, dark): https://claude.ai/artifact/NubXM3ndPL5PSGWULDyyyH

## Audit (live data + screens, 2026-12-16)

- Story-page editors (Heritage, Craftsmanship, About, Testimonials) used one
  open form per row, each with its own Save/Remove and a typed "Sort order".
  Heritage: 64 boxes, ~6,300 px, 10 Save buttons.
- Settings: accordion, a Save per block; delivery fee/minimum folded beside
  emails; button label "Save delivery terms terms".
- Menu & footer: technical row labels ("All Products — /collections · Page"),
  faint Edit/× buttons, no picture of the menu.
- Stockists: "Announced" + "Public: Live" columns for one state.
- Testimonials: 3 sample voices, hidden, no Arabic.
- Old "← Content" back links; Announcement bar under Marketing.

## Owner answers (2026-12-16)

1. Stockists — OK. On inspection both rows were already `comingSoon` (the Desk
   labelled that "Announced"); Cairo kept, **Dubai hidden** (`isPublished=false`).
2. **Deleted the 3 sample testimonials.** Backup (with Dubai row):
   `khem-backups/stage9-testimonials-dubai-2026-12-16.json`.
3. Move Announcement bar to Website — yes (9.4).
4. One "Save all changes" per page for story pages and Settings — yes.

## Plan

9.1 Row editor + story pages · 9.2 Settings · 9.3 Menu & footer ·
9.4 Stockists, Journal, Announcement bar, back links.

## 9.1 done — story pages

- `ContentRowsEditor` rebuilt in place, same props + optional `leadField` /
  `summaryField`, same create/update/delete actions and payload (`id`, fields,
  `sortOrder`). Rows are one line (lead · title · first line of text · chips:
  Changed / Hidden / EN + AR / Arabic: n missing) and open in place; English
  beside its `_ar` twin (Arabic RTL); up/down arrows — position becomes
  `sortOrder`, and only rows whose number changes become unsaved. A refused
  row opens itself. Remove stays immediate behind a confirm.
- Arabic "missing" only counts English with letters ("300+", "2025" don't).
- `SaveAllFrame` (new): page-wide sticky "Save all changes / Discard" over the
  unsaved-changes provider's `saveAll()`; Discard remounts. Editors inside a
  frame hide their own Save (`useInSaveAllFrame`); outside (Home page
  pillars) they keep it.
- Heritage, Craftsmanship, About, Testimonials: AdminCard sections, one save,
  back links removed. Story pages overview: cards with counts and Arabic
  status per page.
- Tested (desktop + phone): open/close, edit → Discard, reorder → 2 rows
  unsaved → Discard restores order, reorder saved and restored (DB checked),
  title saved and restored (DB checked), refused save (empty title) reopens
  the row with its error and writes nothing, add draft → Cancel, Home page
  pillars keep their own Save.

## 9.2 done — Settings

- One page in a `SaveAllFrame`, four always-open cards with a sticky index
  (desktop): **Delivery & gifts — what customers pay**, **Store emails**,
  **Contact page**, **Social links**. One "Save all changes".
- Delivery: a live sentence of what a customer pays ("A customer with EGP 950
  in the bag pays EGP 80…"), and while edited, what is saved now. Display only;
  checkout still reads the saved row. "Save delivery terms terms" fixed (the
  button only shows outside a frame now anyway).
- Gift switches still apply on flip (said on the page) — a switch that waits
  for Save reads as broken.
- Contact lines and social links moved onto `ContentRowsEditor` (same actions,
  same payload `id`/fields/`sortOrder`); `ContactChannelsEditor.tsx` and
  `SocialProfilesEditor.tsx` removed (no other users).
- `src/lib/admin/arabic-gap.ts` `needsArabic()`: emails, links, phone-like and
  figure values don't count as missing Arabic — shared by the row editor and
  the Story pages overview.
- Tested: fee 80→90 shows the sentence + "Now: EGP 80"; Discard restores;
  bad wholesale email refused and marked, nothing written; social order saved
  and restored (DB checked); phone layout. **Delivery fee was not saved** — it
  is live money.

## 9.3 done — Menu & footer

- "What visitors see": a dark preview of the three header columns (shown,
  in-menu entries; children and the collections a shelf prints by itself).
- Rows in plain words ("Opens /new-arrival", "Shelf Body Care — shows Body
  Mist, Hair Mist", "Heading over 5 links"); chips Hidden / Menu only / Footer
  only / Arabic missing; bordered Edit; ↑ ↓ as on other lists.
- **Remove now asks** (× → Remove / Keep) — it used to delete on one click.
- Entry form is its own component with `useUnsavedGuard`, so leaving with a
  half-edited entry asks; "Opens / Shelf / Own wording / Small line beneath"
  wording.
- **Arabic wording editable**: `label_ar` / `desc_ar` added to the admin read
  (`ADMIN_NAV_LINK_COLUMNS`), the form (RTL, beside English) and the Zod schema
  as optional `arabicTwin`s; `toRow()` writes them only when sent, so no caller
  can blank a stored translation. Previously rewording English left the old
  Arabic in place silently.
- Moves and removals still apply at once (existing actions unchanged); the page
  says so.
- Tested: Signature opened with its Arabic shown, edited → leave guard asked →
  reverted → left freely; saved unchanged → DB Arabic intact (updatedAt only);
  Remove → Keep left all 22 links; phone layout.

## 9.4 done — Stockists, Journal, Announcement bar, back links

- Stockists: one "Visitors see" chip — Hidden / Coming soon / Open (hidden
  wins); the publish button says what it does (Show / Hide, still confirms);
  bordered Edit; form option "Coming soon — listed as opening, no address or
  hours yet" (was "Announced").
- Journal: Languages column (EN + AR / Arabic: n missing, `needsArabic()`),
  dates as "1 Jul 2026", Featured chip, bordered Edit; `StatusToggle` restyled
  to the Desk button (also used on product and expense screens — style only).
- Announcement bar moved from Marketing to Website, after Home page (route
  unchanged).
- Last "← Content" back link (Home page) removed; `ContentBackLink.tsx`
  deleted (no users).
- Tested: stockists show Cairo "Coming soon" / Dubai "Hidden"; journal shows
  6 EN + AR; Unpublish → Confirm appears (not pressed, all 6 still published);
  Announcement bar active under Website. tsc + eslint over all admin clean.

## Stage 10 done — full audit (2026-12-16)

- Desk: 48 routes (every menu entry + product/collection detail + every
  "new" form), desktop and 390 px: all load, no error text, no page errors,
  no sideways scroll. Arabic Desk (/ar/admin…) spot-checked: 6 routes fine.
- Shop as a signed-out visitor (separate browser session): 21 routes × EN/AR
  on desktop (42) and 18 × EN/AR at 390 px (36): all clean.
- Content from today verified on the live pages: /stockists lists Cairo only;
  no sample testimonials; Heritage timeline in order with its 3 values;
  /contact lines + social links; Arabic menu wording on /ar.
- Shopper path: Add to Bag → bag (complimentary delivery above EGP 1,000) →
  checkout renders; empty submit refused on 5 fields, order count unchanged
  (3). Non-Egypt countries are refused by checkout ("delivers within Egypt
  only") — existing behaviour, fine.
- Account pages (/account, /account/orders, /ar/account) load.
- `next build` of HEAD in a throwaway worktree: compiled, exit 0, 168 routes.
  (A symlinked node_modules makes Turbopack panic; an APFS clone `cp -cR` works.)
- Not run: a Paymob sandbox payment — it writes a real order row to the live
  database; payment code is unchanged since the owner's 2026-12-13 sandbox pass.

## Orders: launch mark and real-money reports (2026-12-16, 0109)

- Found: `"Order"."paymentTest"` (Paymob test keys, 0088) was never read by a
  report, so sandbox payments would have counted as revenue after launch.
- `0109_reports_real_orders.sql` (APPLIED to prod 2026-12-16):
  `"BoutiqueSetting"."reportsFromOrderId"` + `reports_start_at()` +
  `order_counts_in_reports(paymentTest, placedAt)`, applied in
  `"SalesLedgerRow"` (Finance, Sales, Items sold), `"DailySales"` (Today),
  `product_sales()`, `channel_split()`. Unset mark = every order counts (as
  before). Orders, customer history, stock and loyalty untouched.
- Counter: `order_number_seq` set to 1002 → next order …-1003 (year comes from
  the order date: `KHEM-2027-1003` in 2027). The 3 real cancelled orders keep
  1142/1152/1209. Paymob is sent the order id, never the number.
- Desk: Finance → "Counting from" (choose the first real order, confirm; move
  or remove later); Sales shows the same line; Orders list marks
  "Test payment".
- Trial in a rolled-back transaction first (no mark: 4 ledger rows; mark on
  1209: 1 row; 1209 as test: 0 of it). In the browser: set mark on 1209 →
  chip + toast → removed again (left empty for the owner).
- ⚠ `npm run db:test:finance` / `db:test:sales` run against PROD and place an
  order inside a rolled-back transaction — **the order-number counter is not
  rolled back** (it consumed 1003; reset to 1002 by hand, no order had it). Both
  suites also fail at setup since the online-only stage (offline stock retired,
  test stock assumptions). Don't run them before launch without resetting the
  counter after; fixing them is a separate task.

**Superseded the same day:** the owner chose test mode instead of a mark — see
`prompts/admin-test-mode.md`. 0110 removed `reportsFromOrderId` /
`reports_start_at()` and set the next real order to …-1000.
