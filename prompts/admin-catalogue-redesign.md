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
