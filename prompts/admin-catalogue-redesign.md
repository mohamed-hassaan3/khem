# Stage 8 — Catalogue redesign (design, awaiting approval)

Part of `prompts/admin-people-and-benefits.md`. Design page (dark, owner's
request): https://claude.ai/artifact/2pw63avaNsZJz1V4Wm4VVj — nothing built yet.

## Audit (live data + code, 2026-12-16)

- Product page ≈7,400 px, four separate saves (product, gallery, story &
  media, archive).
- Arabic held in DB but not editable: product subtitle/format/badge/notes/
  set contents (form edits only description + story AR); collection form 0 of
  4 Arabic fields; category form 0 of 3. Scent families do edit Arabic.
- No upload: every photo/film is a pasted Cloudinary URL; no Cloudinary keys.
- 7 of 28 products have no cost → no profit in Finance.
- 6 sets have one photo each.
- Products list: no photo/type/language status, collection as slug, no
  type/needs-attention filters, Archive beside Edit.
- Collections list mixes merchandising pages (Best Sellers, all-collections).
- Category vs collection unexplained; "Gift Sets"/"Discovery" are both.
- Scent families and ingredients editable in two places each.
- Stock: one product at a time; no "receive a delivery"; no low-stock email.

## Plan

8.1 Products list · 8.2 Product editor (tabs, one save, readiness checklist,
all Arabic) · 8.3 Photo/film upload (needs Cloudinary keys) · 8.4 Collections,
categories, scent families (cards, Arabic; shop pages → Website) · 8.5 Stock:
receive a delivery.

## Decisions asked

1. Connect Cloudinary for uploads (recommended yes; keys in server env only).
2. "Ready to sell" warns, doesn't block (recommended).
3. Move Best Sellers / All collections / New arrivals to Website → Shop pages
   (recommended).
4. List the 7 products without cost for the owner.

## Owner answers (2026-12-16)

1. Cloudinary connected: CLOUD_NAME / API_KEY / API_SECRET in `.env.local` and
   `/srv/khem/shared/.env.production` (600), values match, API ping 200
   (Free plan). Server-side signed upload only; the secret never reaches the
   browser.
2. "Ready to sell" **warns**, never blocks.
3. Move Best Sellers / All collections / New arrivals to Website → Shop pages.
4. Set costs: owner fills them in later (show "no cost" warnings meanwhile).

## 8.1 done (b0c7138) · 8.2 done

8.2: `ProductEditor` (tabs Essentials / Words EN-AR / Scent / Photos & film /
Visibility, ready-to-sell checklist, one sticky Save bar + Discard). Blocks
tagged `data-tab`, hidden by CSS in `globals.css` (never unmounted). Provider
gained `dirtyCount` + `saveAll`; gallery and story editors now guard unsaved
work (they did not before). New Arabic fields: subtitle, format, badge, set
contents, top/heart/base notes (`PRODUCT_ARABIC_KEYS`, optional so absent =
untouched; written after create because `create_product_with_initial_stock`
predates them). Archive stays immediate (not part of Save).

Tested on archived Sphinx: Arabic subtitle saved → only that column changed →
reverted → row identical to before; Discard leaves nothing; a refused save
jumps to the tab with the error and writes nothing.

## 8.3 done — photo & film upload

- `src/actions/admin/media.ts` `signMediaUpload` (requireAdmin, folder pinned
  under `khem/`, `allowed_formats` + timestamp signed with the secret, SHA-1 as
  Cloudinary's signed-upload scheme). Secret never leaves the server.
- `src/components/admin/MediaUpload.tsx`: pre-checks type/size (Free plan:
  images 10 MB, films 100 MB), direct XHR upload with progress, post-checks
  size/shape (warnings only).
- Gallery: drop area, rows prefilled "Name — photo N"; film and bottle
  cut-out: upload buttons. Paste still works.
- `next.config.ts` CSP `connect-src` += `https://api.cloudinary.com` (upload
  endpoint only). Ships with the next deploy; VPS keys already set.
- Tested: real upload on archived Sphinx → row added → Discarded (Sphinx
  identical) → test asset destroyed via API (`ok`).

## 8.4 done — collections, categories, shop pages

- Collections list → cards (photo, shelf, live bottle count, Arabic status,
  home page, order); shop pages removed from it.
- Arabic editable beside English: collections (name, description, card
  subdescription, banner/card alt), categories (name, description, banner alt),
  shop pages (name, description, banner alt). `arabicTwin` = optional, absent
  leaves stored Arabic alone. Photo upload buttons on all three forms.
- **Bug fixed:** `categoryFields` carried `subdescription`, a column Category
  doesn't have → every category save failed (PGRST204). Removed; verified by
  saving Fragrances unchanged (no column changed).
- New Website → Shop pages (`/admin/shop-pages`): Best Sellers, All
  collections (same editors/URLs), New arrivals (tagged products).
- Menu: Catalogue = Products · Collections · Categories · Scent families ·
  Stock.

## 8.5 done — Stock → Receive a delivery

- New tab **Stock → Receive a delivery** (`/admin/inventory/receive`) and a
  "Receive a delivery" button on Quantities. One sheet of every live product,
  grouped by collection (filter chips): Now · Arrived · After. Empty boxes are
  skipped; anything but a whole number ≥ 1 is highlighted and blocks the save.
- Optional note (≤ 120) becomes the reason on every line: "Delivery — <note>",
  or "Delivery received".
- `receiveDelivery()` (`src/actions/admin/inventory.ts`): `requireAdmin()`
  first, Zod (1–200 lines, 1–100 000 each), then the same `add_stock_movement()`
  as "Add stock" per line (ONLINE), so each product gets its own Stock history
  row. A failing line doesn't stop the others; the message names it. Logs counts
  only. `addStockMovement`'s reason widened from two literals to text (the DB
  column was always free text). No migration.
- Archived products are not listed (still receivable from their own page).
- Unsaved-changes guard on the sheet; sticky bar "N products · M bottles
  arriving" [Clear] [Add to stock].
- Tested in the browser (desktop + phone): sums, invalid input, guard dialog,
  Clear. **The save itself was not run against live stock** — first real use
  is the owner's next delivery (or a 1-bottle test they approve).
