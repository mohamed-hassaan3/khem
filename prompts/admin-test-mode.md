# Test mode and order numbers (2026-12-16)

## Owner decisions
- Real numbers: next real order **KHEM-2027-1001** (owner chose 1001; 0110 set 1000, 0112 moved to 1001 — counter set
  in 0110). The 3 real cancelled orders keep 1142/1152/1209 in history.
- The 0109 "Counting from" mark is **removed** (0110 drops the column and
  `reports_start_at()`); reports keep excluding every test order.
- Test mode in Desk → Settings, owner-controlled. TEST orders hold stock and
  send emails (owner: yes to both). Card testing after launch via a sandbox key
  set, "like the admin-only sandbox".

## How it works
- `"BoutiqueSetting"."testMode"`. Checkout (`src/actions/checkout.ts`): an
  order is TEST when a signed-in admin (`getAdminActor()`) places it while test
  mode is on — or pays by card on store test keys (pre-launch admin sandbox).
  `place_order()` gets `testOrder: true` → `TEST-YYYY-NNNN` from
  `test_order_number_seq` and `paymentTest = true` at insert. Desk phone orders
  never pass it. Customers: never.
- Keys (`src/lib/paymob/server.ts`): `paymobConfigForOrder(paymentTest)` —
  TEST order → store keys if they are test keys, else `PAYMOB_SANDBOX_*` (must
  be test keys); real order → store keys only if live. Used by start, settle,
  reconcile, refunds. Callback accepts the store or sandbox HMAC secret;
  settlement then requires the signed `integration_id` to belong to the order's
  own keys (rail guard) — a sandbox payment cannot settle a real order.
- `delete_test_orders()` (0110, tidied in 0111): for rows both `TEST-%` and
  `paymentTest`, cancel via `set_order_status` (restock, credits, codes,
  bundles, points reversed), delete its stock-history lines and bell read
  markers, delete the order; when none are left the TEST counter restarts.
- Desk: Settings → Test mode (switch, count, Delete test orders), "Test mode
  on" badge in the top bar, Orders "Test order" label + "Test orders" filter;
  checkout shows a notice to the admin only.

## Tested
- Rehearsals in rolled-back transactions (0110: TEST order numbered, holds
  stock, out of reports, deleted with stock back; 0111: counter restart).
- Live: switched on → badge; shopper checkout has no notice, admin's has;
  admin COD order → TEST-2026-0001, Desert Lily 50→49, not in Finance/Today/
  ledger, real counter unchanged; Orders filter + label; Delete test orders →
  gone, Desert Lily 50; switched off. Counters: next real …-1000, next test
  …-0001.
- Key selection + rail guard: 18 cases with fake keys, all pass (before launch,
  after launch with/without sandbox, live keys in sandbox slot refused, kill
  switch, cross-rail payments refused).
- Not run here: a real sandbox card payment (no Paymob keys on the laptop). On
  the server before launch, TEST card orders use the current test keys.
