# Stage 2 — Online only

Part of `prompts/admin-people-and-benefits.md`. Owner: "make that system only
for online … delete anything related to counter in products and inventory,
financial"; keep the manual order as a phone / WhatsApp order (2026-12-15).

## Facts (live DB, read 2026-12-15)

- All remaining orders are `channel = ONLINE`. Stage 0 set every product to
  50 online / 0 offline.
- `place_order()` defaults `channel` to **OFFLINE** when the payload has none,
  and moves stock on the order's channel. Storefront checkout sends `ONLINE`
  (`actions/checkout.ts`). The manual order form could send `OFFLINE`, which
  would now fail on 0 offline stock.
- Offline stock paths: `set_channel_stock(OFFLINE)`, `record_offline_sale`,
  `transfer_stock`, `create_product_with_initial_stock(…, p_initial_offline)`,
  `add_stock_movement(OFFLINE)`, delivery terms row `OFFLINE`.

## Decisions

- **No change to `place_order()` or any money function.** The app always sends
  `ONLINE`; the database is left able to read old rows.
- Columns (`inventoryOffline`, `Order.channel`, delivery `OFFLINE` row) stay in
  the database for now; the Desk stops reading or writing them.
- Optional safety migration (needs owner OK, prod DB):
  `0106_online_only.sql` — `check ("inventoryOffline" = 0)` on `Product`, so
  nothing can ever put stock back on a shelf that no longer exists.
- "Walk-in" → **Guest** (bought without an account). URL filter `?account=guest`,
  old `?account=walkin` still accepted.
- Manual order → **Phone / WhatsApp order**; always online stock and online
  delivery terms.

## Files

- Orders: `schemas/orders.ts` (manual channel = ONLINE only),
  `actions/admin/orders.ts`, `components/admin/OrderForm.tsx`,
  `admin/orders/page.tsx`, `admin/orders/new/page.tsx`,
  `admin/orders/[orderNumber]/page.tsx`, `components/admin/AdminOrderList.tsx`,
  `admin/page.tsx` (Today).
- Stock: `admin/inventory/page.tsx`, `inventory/[slug]/page.tsx`,
  `inventory/history/page.tsx`, `components/admin/InventoryEditor.tsx`,
  `actions/admin/inventory.ts` (remove offline sale + transfer),
  `components/admin/ProductForm.tsx`, product create action (initial offline 0).
- Money: `admin/sales/page.tsx`, `sales/items/page.tsx`, `finance/page.tsx`,
  `finance/reports/page.tsx`, `analytics/page.tsx` (channel filters/columns).
- Settings: `components/admin/DeliverySettingsForm.tsx` (online terms only).
- People: `admin/customers/page.tsx`, `customers/[id]/page.tsx`,
  `customers/export/route.ts`.

## Security

Every touched action keeps `requireAdmin()` first and Zod parsing; the manual
order schema rejects anything but `ONLINE`.

## Acceptance

- No admin screen mentions counter, in store, offline, boutique sale or walk-in.
- A phone order can be recorded and takes stock from the online count.
- Stock pages show one number per product; history has no channel filter.
- Sales / Finance / Reports have no Online/Offline switch; totals unchanged.
- `tsc`, lint pass; desktop + phone checked.

## Manual test

1. Today → "+ Phone order" → record 1 bottle, cash, mark not paid → product's
   stock goes 50 → 49; cancel the order → back to 50. (Test on localhost only
   with a product chosen by the owner, or skip — this writes to the live DB.)
2. Stock → one figure per product; open a product → no offline field.
3. Orders → no "In store" filter.
4. Sales, Finance, Reports → no channel switch.
5. People → filter chips Registered / Guest.
6. Settings → Delivery shows one set of terms.
