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
