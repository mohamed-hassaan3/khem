# Card & wallet payments: replace Stripe with Paymob

Requested by the owner on 2026-12-08: "replace stripe integration to paymob, and
testing and high security — be ready for bank account and registration, then
work." **Audit done; nothing changed yet.** This prompt is the plan to approve.

## Goal

1. **Replace Stripe with Paymob** for online payments: cards (Visa, Mastercard,
   Meeza) and mobile wallets (Vodafone Cash and the others) first.
2. **Fully testable today** in Paymob's sandbox, with test keys and test cards,
   end to end on the real site — **visible to admins only**, so customers keep
   seeing cash on delivery.
3. **Go-live is config, not code:** once the bank account and registration are
   done and Paymob issues live keys, the owner swaps the environment variables
   and flips one switch.
4. **High security** throughout (see Security requirements). It keeps every
   protection the Stripe integration had, and adds reconciliation and an admin
   refund path.

Out of scope here: kiosk/Fawry-style cash codes, BNPL (ValU, Souhoola…), Apple
and Google Pay. They use the same Intention + callback path but **can't be
tested in Paymob's sandbox** (Paymob, Aug 2026). They can be added later as
config plus one live check each. Cash on delivery is unchanged.

## Skills read

- `AGENTS.md` (§6 stack, §10 admin gate, security checklist); working agreement:
  payments change only with the owner's explicit request (given).
- `supabase` skill: migration, RPC and RLS conventions (migrations are applied by
  the owner by hand).
- **Paymob, official sources only.** developers.paymob.com is a client-rendered
  app that couldn't be fetched, so the API facts below come from Paymob's own
  GitHub organisation:
  - `PaymobAccept/API-Postman-Collections`: "Intention APIs", "Refund & Void &
    Capture APIs", "Transaction Inquiry API", EGY environment
    (`base_url = https://accept.paymob.com`).
  - `PaymobAccept/Paymob-AI-Integration-Skill` (Paymob's official integration
    guide, updated Nov 2026): references for intention-api, hmac-verification,
    transaction-inquiry, test-credentials, testing-guide, code-frontend,
    post-integration.
  - Each fact is re-checked against the owner's Paymob dashboard and API
    Explorer during implementation; anything that differs wins over this file.

## Existing code inspected

- **Stripe is wired in but switched off** (`STRIPE_PAYMENT_ENABLED` unset), so
  production takes **cash on delivery only** today. The live webhook's
  `{"error":"unconfigured"}` is the designed answer, not a fault.
- The design worth keeping, file by file:
  - `src/lib/stripe/server.ts`: keys are server-only (`server-only`); a separate
    activation flag doubles as the kill switch; `isCardPaymentAvailable()` is
    the single question.
  - `src/actions/checkout.ts`: writes the order (PROCESSING/UNPAID/CARD, stock
    reserved) **before** any payment, with every figure derived from the
    catalogue under a lock.
  - `src/app/api/checkout/intent/route.ts`: takes `{ orderId }` only (no
    amount), reads `totalInCents` from the row, and checks four guards
    (PROCESSING, UNPAID, CARD, < 30 min). It is rate-limited (20/10 min) and
    reuses the existing intent.
  - `src/app/api/webhooks/stripe/route.ts`: the **only** place an order becomes
    paid. Signature verified on the raw body; event ledger
    (`record_stripe_event`, 0054) plus per-order idempotency
    (`settle_order_payment`, 0016/0017/0026/0059) gating the customer email;
    amount and currency cross-checked against the row; 200 once handled.
  - `src/app/api/cron/sweep-unpaid-orders`: cancels and restocks CARD orders
    still unpaid after 30 minutes.
  - Refunds are issued in Stripe's dashboard and recorded by the `charge.refunded`
    webhook. The admin has no refund call.
  - UI: `PaymentStep.tsx` and `CardPaymentForm.tsx` (embedded Stripe Elements),
    `/checkout/confirmed` (copes with the webhook not having arrived yet).
  - CSP (`next.config.ts`) allows `js.stripe.com`, `hooks.stripe.com` and
    `api.stripe.com`.
  - `Order.stripePaymentIntentId` is shown in the admin order page.
- Checkout always collects the customer's phone (`schemas/checkout.ts`), which
  Paymob requires in `billing_data`.

## Paymob facts the plan relies on (from the sources above)

| Need | Paymob |
| :-- | :-- |
| Create a payment | `POST https://accept.paymob.com/v1/intention/`, header `Authorization: Token <SECRET_KEY>`. Body: `amount` (**piastres**, the same minor unit as `totalInCents`), `currency: "EGP"`, `payment_methods` (integration IDs), `items` (`name`, `amount`), `billing_data` (**`phone_number` required**; name, email, address…), `special_reference` (our order id → returned as `merchant_order_id`), `extras`, `notification_url`, `redirection_url`, `expiration` |
| Response | `client_secret`, `id`, `intention_order_id`, `payment_methods`, `status` |
| Pay | Redirect to `https://accept.paymob.com/unifiedcheckout/?publicKey=<PUBLIC_KEY>&clientSecret=<client_secret>`. Card, 3-D Secure and wallet OTP all happen on Paymob's page; **our site never sees card data**. `client_secret` is single-use |
| Confirmation | "Transaction processed callback": **POST** to `notification_url`, data in `body.obj`, signature in **`?hmac=`** |
| Signature | **HMAC-SHA512** (key = dashboard HMAC secret), lowercase hex, over these 20 `obj` values concatenated with no separator, **in this order**: `amount_cents`, `created_at`, `currency`, `error_occured`, `has_parent_transaction`, `id`, `integration_id`, `is_3d_secure`, `is_auth`, `is_capture`, `is_refunded`, `is_standalone_payment`, `is_voided`, `order.id`, `owner`, `pending`, `source_data.pan`, `source_data.sub_type`, `source_data.type`, `success`. Booleans → `true`/`false`. Paymob's worked example string is used as a unit-test vector |
| Customer redirect | Query params on `redirection_url`. **Not authenticated.** UX only, never order state |
| Refund / void | `POST /api/acceptance/void_refund/refund` `{transaction_id, amount_cents}` and `/void_refund/void` `{transaction_id}`, header `Authorization: Token <SECRET_KEY>` |
| Reconcile | `POST /api/auth/tokens {api_key}` → short-lived token; `GET /api/acceptance/transactions/{id}?token=…`, `GET /api/ecommerce/orders/{order_id}?token=…` |
| Test mode | Same URL; test vs live is decided by the keys and integration IDs. Test cards: Mastercard `5123456789012346`, Visa `4111111111111111` (exp 01/39, CVV 123); test wallet `01010101010`, MPIN/OTP `123456`. Sandbox data is kept 30 days |
| Not documented | Whether a refund also sends a callback (Paymob advises refunding from your own admin and re-reading the transaction); callback source IPs; how `null` fields are stringified for the HMAC |

## Decisions (proposed)

1. **Hosted Unified Checkout (redirect), not the embedded Pixel form.** This is
   the safest choice:
   - **No card data and no third-party script on khemperfumes.com.** The CSP
     loses every Stripe origin and gains nothing: a redirect is a navigation,
     which CSP doesn't restrict.
   - **More payment methods:** it supports wallets, where Pixel does card,
     Apple Pay and Google Pay only.
   - **The cost:** the customer leaves the site for Paymob's page for a minute.

   Pixel can be added later behind the same server code if the owner wants the
   form embedded.
2. **The money rule doesn't change:** an order becomes PAID **only** from a
   verified Paymob callback, or from reconciliation reading Paymob's API. Both
   take the same idempotent database path. The browser's redirect never marks
   anything paid.
3. **Activation:** `PAYMOB_PAYMENT_ENABLED` (off unless `true`/`1`) plus all
   keys present gives `isOnlinePaymentAvailable()`. The webhook never consults
   the flag, so payments in flight still settle after the switch goes off.
4. **Admin-only sandbox on the real site.**
   - While the keys are **test** keys, the card/wallet option is offered **only
     to a signed-in admin** (`getAdminActor()`, checked on the server in the
     checkout action and the intent route, not just hidden in the UI).
   - The owner can then pay real test orders on khemperfumes.com with test
     cards, and Paymob's callback reaches the real public webhook. Paymob can't
     call `localhost`, and this needs no tunnel.
   - Customers see cash on delivery only.
   - With **live** keys, the option is offered to everyone once the flag is on.
   - Test-mode orders are marked `paymentTest = true` and excluded from finance
     reports.
5. **Mode safety:** the mode is read from the key prefixes (`_test_` /
   `_live_`). The server refuses to start the rail if the secret and public
   keys are from different modes, the classic activation mistake. It logs the
   mode, never a key.
6. **Database: additive migration `0088_paymob_payments.sql`**, which the owner
   applies; nothing is dropped:
   - `"Order"` gains `paymentProvider`, `paymobIntentionId`, `paymobOrderId`,
     `paymobTransactionId` (unique), `paymentTest`.
   - A `"PaymobCallbackEvent"` ledger (unique transaction id), with a
     `record_paymob_event()` function on the same pattern as 0054.
   - `settle_order_payment_paymob(order_id, transaction_id)` (compare-and-set
     UNPAID → PAID, returns true once). The existing failure and refund status
     functions are reused.
   - Stripe columns and tables stay, read-only for history, and can be dropped
     in a later migration.
7. **The callback handler** (`/api/webhooks/paymob`):
   - Raw body with a 64 KB cap.
   - Zod-validated `obj`.
   - Constant-time HMAC check: a missing or wrong `hmac` gets **401** and
     nothing else.
   - Order found by `merchant_order_id` and cross-checked against `extras`.
   - `amount_cents` must equal `totalInCents` and `currency` must be `EGP`; any
     disagreement settles nothing and logs a loud alarm.
   - Ledger insert, then settle; the email goes out only when settle returns
     true.
   - Paid = `success && !pending && !is_voided && !is_refunded &&
     !has_parent_transaction`.
   - A failed card leaves the order payable inside its window, so the customer
     can retry.
   - A refund or void callback for a known transaction is confirmed through the
     inquiry API, then the order is set to REFUNDED.
   - Unknown or foreign orders are logged and answered 200 (nothing to retry).
   - `null` fields: both `""` and `"null"` are tried as the stringification,
     since the HMAC still needs the secret, so this weakens nothing. The one
     that matches is logged so it can be pinned after the first wallet test.
8. **Payment start** (`/api/checkout/intent`, kept and rewritten):
   - Same four guards, the rate limit, and amount from the row only.
   - Creates the intention with:
     - `special_reference = <order id>` (plus an attempt suffix on a retry,
       since uniqueness rules aren't documented); `extras.orderId`
     - `expiration` ≤ the 30-minute window
     - `notification_url = https://khemperfumes.com/api/webhooks/paymob`
     - `redirection_url = …/checkout/confirmed?order=<number>`
     - `items` from the order lines
     - `billing_data` from the order; Paymob needs every field, so missing
       address parts are sent as `"NA"`, verified in the sandbox
   - It returns the **Unified Checkout URL** (never the secret key).
   - A fresh intention is created per attempt, because `client_secret` is
     single-use.
9. **Reconciliation cron**, every 15 min:
   - CARD orders still UNPAID with an intention, aged 5–60 min, are looked up
     through the inquiry API.
   - A paid transaction settles through the **same** idempotent function.
   - This closes the "callback lost" gap before the sweeper would cancel a
     paid order.
   - The sweeper checks Paymob once more before cancelling a card order that
     has an intention.
10. **Admin refund** (new, `requireAdmin()` first):
    - "Refund via Paymob" on a PAID Paymob order, full amount only to start.
    - A confirmation dialog, then the refund API.
    - The transaction is re-read through the inquiry API, then the order is set
      to REFUNDED through the existing status function (which restocks and
      emails, as today).
    - It is never marked REFUNDED from the 200 response alone.
11. **Stripe removal:**
    - Delete `src/lib/stripe/*`, `/api/webhooks/stripe`, and the Stripe
      Elements form.
    - Remove the packages `stripe`, `@stripe/stripe-js` and
      `@stripe/react-stripe-js`.
    - Remove the CSP origins and the `STRIPE_*` env vars.
    - Replace `STRIPE-SETUP.md` with `PAYMOB-SETUP.md`.
    - The `/api/webhooks/stripe` URL answers 410 Gone, so a forgotten Stripe
      endpoint doesn't hit a 404 storm.

## Environment variables (new)

```
PAYMOB_SECRET_KEY=          # Intention, refund, void. Server only.
PAYMOB_PUBLIC_KEY=   # Unified Checkout URL. Safe in the browser.
PAYMOB_HMAC_SECRET=         # Callback signature. Server only.
PAYMOB_API_KEY=             # Inquiry (reconciliation, refund confirmation). Server only.
PAYMOB_INTEGRATION_ID_CARD= # Test ID now, live ID at go-live.
PAYMOB_INTEGRATION_ID_WALLET=
PAYMOB_PAYMENT_ENABLED=     # true = on. Anything else = off.
```

## Files likely to change

- New: `src/lib/paymob/{server.ts,hmac.ts,api.ts,types.ts}`,
  `src/app/api/webhooks/paymob/route.ts`,
  `src/app/api/cron/reconcile-payments/route.ts`, `src/actions/admin/refunds.ts`,
  `scripts/paymob-hmac.test.ts`, `supabase/sql/0088_paymob_payments.sql`,
  `PAYMOB-SETUP.md`
- Rewritten: `src/app/api/checkout/intent/route.ts`,
  `src/components/checkout/PaymentStep.tsx` (card form → "Pay with card or
  wallet" handoff), `src/actions/checkout.ts` (availability and the admin-only
  test rule), `src/app/api/cron/sweep-unpaid-orders/route.ts` (Paymob check
  before cancel), `/checkout/confirmed` (reads the redirect for display only)
- Edited: `next.config.ts` (CSP minus Stripe), admin order page (Paymob ids,
  refund button), finance reports (exclude `paymentTest`), `src/types/order.ts`,
  `src/schemas/db/orders.ts`, `en.ts`/`ar.ts` dictionaries, `.env.example`,
  `deploy/env.production.example`, `deploy/cron/khem.crontab`, `AGENTS.md` §6
  (Payments row)
- Deleted: `src/lib/stripe/*`, `src/components/checkout/CardPaymentForm.tsx`,
  `src/app/api/webhooks/stripe/route.ts` (→ the 410 stub), `STRIPE-SETUP.md`

## Security requirements

- **Secrets:** server-only modules (`import "server-only"`). The secret key, API
  key and HMAC secret never reach the browser, logs or error messages. Only the
  public key is `NEXT_PUBLIC_`.
- **Amount authority:** the amount is read from the order row only, never from
  the request or the redirect.
- **Callback authenticity:** HMAC-SHA512 compared in constant time
  (`timingSafeEqual` on equal-length buffers). Missing, short or malformed
  signatures are rejected before parsing anything else, and the callback never
  acts on an unverified field.
- **Defence in depth:** amount, currency and order cross-checks; idempotent
  ledger plus compare-and-set; the email is gated on the settle result.
- **Abuse limits:** the intent route keeps its rate limit; the webhook has a
  body-size cap; outbound calls have a 10 s timeout and are never retried in a
  way that could double-charge (refunds aren't auto-retried).
- **Authorisation:**
  - admin refund and the test-mode rail require `requireAdmin()` /
    `getAdminActor()` on the server
  - the cron route requires `CRON_SECRET`, as the existing crons do
  - the webhook stays outside Clerk
- **No PAN storage:** only Paymob's masked last four digits and card brand, if
  shown at all.
- **CSP:** strictly smaller, since every Stripe origin is removed.
- **Cloudflare:** `/api/webhooks/paymob` must never be challenged (Bot Fight
  Mode is already off; the runbook says so).
- `npm audit` stays clean after the Stripe packages are removed.

## Acceptance criteria

- **Unit:**
  - the HMAC builder reproduces Paymob's worked-example concatenation exactly;
    sign/verify round-trips; tampering with any one of the 20 fields fails
  - missing or short `hmac` → false
  - null fields are handled as decided
  - payload parsing rejects malformed `obj`
- **Sandbox, on the live site as admin, test keys:**
  1. A card test order → Paymob page → 3-D Secure → back on `/checkout/confirmed`.
     The order is PAID through the **verified callback**, the email is sent
     once, and stock stays reserved.
  2. The same order's callback replayed → 200, no second email, no change.
  3. A wallet test payment → PAID.
  4. Paymob's page abandoned → the order stays UNPAID; after 30 min the sweeper
     cancels and restocks it.
  5. A forged callback (bad `hmac`) → 401, nothing changes. A changed
     `amount_cents` with a valid signature can't be produced, and the
     cross-check is unit-tested.
  6. Admin refund → Paymob refund → inquiry shows `is_refunded` → the order is
     REFUNDED, restocked, and the customer is emailed.
  7. Reconciliation: with the callback blocked (by temporarily using a dead
     `notification_url` in a test intention), the cron settles the order from
     the inquiry API.
- **As a customer:** with test keys, the card option is **invisible** and the
  intent route refuses (403) for anyone but an admin.
- **Cleanup:** no `stripe` string remains in `src/`, `package.json` or the CSP.
  `tsc`, `eslint`, unit tests and `next build` all pass.

## Checks to run

```bash
npx tsc --noEmit && npx eslint && npx tsx --test scripts/*.test.ts && npx next build
grep -rni stripe src package.json next.config.ts   # → nothing (comments in history migrations aside)
curl -s -X POST https://khemperfumes.com/api/webhooks/paymob -d '{}'  # → 401
```

## What the owner needs to do

**Now (test mode, no bank account needed):**
1. Sign up at paymob.com (Egypt) and open the **dashboard in Test mode**.
2. Copy from **Settings → API Keys**: Secret Key, Public Key, API Key, HMAC
   Secret.
3. From **Settings → Payment Integrations**: the **test** Integration IDs for
   **Card** and **Mobile Wallet**.
4. Put them in `/srv/khem/shared/.env.production` (never in chat or git), set
   `PAYMOB_PAYMENT_ENABLED=true`, run `deploy.sh`, and apply
   `0088_paymob_payments.sql` in the SQL Editor.
5. Do the sandbox test list above, signed in as admin.

**Go-live (after the commercial registry, tax card and bank account):**
1. Complete Paymob's merchant activation (KYC documents, bank account for
   settlement).
2. Paymob issues **live** keys and live Integration IDs.
3. Swap the env values and run `deploy.sh`: no code change.
4. Make one small real purchase and refund it from the admin.

## Manual test steps (after implementation)

`PAYMOB-SETUP.md` carries them in order. In short:
1. Sign in as admin → add a perfume to the bag → checkout → choose **card** →
   on Paymob's page pay with `5123456789012346`, 01/39, CVV 123 → complete 3-D
   Secure.
2. The confirmation page shows the order. Within seconds the admin order page
   shows **PAID**, with the Paymob transaction id. One confirmation email
   arrives.
3. Repeat with **wallet** `01010101010`, MPIN/OTP `123456`.
4. Sign out, or use a private window: the checkout offers **cash on delivery
   only**.
5. In the admin, refund the card order: it shows REFUNDED, and Paymob's
   dashboard shows the refund.

---

## Outcome (2026-12-08) — read before reusing this prompt

Implemented on `feat/paymob` with the two recommended choices (hosted Unified
Checkout redirect; admin-only sandbox). Local commits; **nothing deployed**.

### Verified

| What | Result |
| :-- | :-- |
| HMAC | `scripts/paymob-hmac.test.ts`, 8 tests. **Reproduces Paymob's documented concatenation string exactly**; SHA-512 lowercase hex; tampering any one of the 20 fields fails; wrong secret / missing / short / non-hex / padded digest fail; both null renderings verify and are reported |
| Payment rules | `scripts/paymob-outcome.test.ts`, 7 tests: paid / pending / failed / child-transaction / refund / void classification; references must be exactly `<uuid>[.attempt]` |
| Migration 0088 | Throwaway Postgres 17. Settle true once, then false; Discovery credits and points run once each; ledger dedupes per (transaction, kind); forget then re-record works; one transaction can't pay two orders (unique index); unknown order raises; anon can't execute or read; re-applying is safe |
| Routes (local production build) | Intent with the rail off → 503. Callback with no or wrong `hmac` → **401**; not JSON or no `obj` → 400; 70 KB body → 413; a TOKEN callback → 200 acknowledged without acting. Stripe webhook → **410**. Reconcile cron without or with a wrong token → 401. CSP contains **no** payment-provider origin. Logs never print request contents |
| Checks | `tsc`, `eslint`, **92 unit tests** (15 new), `next build`: pass. `npm audit`: same 4 pre-existing findings as main, none new |

**Not verifiable here (needs the owner's Paymob test keys and migration 0088
applied):** the real sandbox flow (intention creation, hosted page, signed
callback, refund API). That is the owner's Part 1 §4 in `PAYMOB-SETUP.md`.

### Deviations from the plan

- **Public key env renamed** `NEXT_PUBLIC_PAYMOB_PUBLIC_KEY` → `PAYMOB_PUBLIC_KEY`.
  Only the server uses it, so as a runtime variable a key swap needs
  `pm2 reload khem`, not a rebuild.
- **Finance:** no SQL change. Finance already excludes CANCELLED and REFUNDED
  orders, so sandbox orders are refunded through the new button as part of the
  test (step 7), and unpaid ones are swept. `paymentTest` is shown on the admin
  order page.
- **Declines leave the order payable**, where Stripe marked it FAILED, because
  a Paymob retry needs a fresh intention. The sweeper still cancels after 30 min.
- **Manual REFUNDED is blocked** for Paymob-paid orders in both admin status
  actions. Refunds go through "Refund via Paymob", which refunds (or voids, if
  unsettled), confirms through the inquiry API, then records.
- **Paid after cancel:** settling is refused and logged `[paymob] ALERT …` for
  a person, never silently resurrected.
- The sweeper runs **daily** (03:00 UTC) per the existing crontab, not every 15
  minutes. The new reconciliation (every 10 min) plus the sweeper's last look
  cover lost callbacks.

### Owner steps (also in PAYMOB-SETUP.md)

1. Apply `supabase/sql/0088_paymob_payments.sql`, then
   `notify pgrst, 'reload schema';`. **Before the deploy**: the new code reads
   the columns.
2. Merge, put the test keys in `/srv/khem/shared/.env.production` with
   `PAYMOB_PAYMENT_ENABLED=true`, deploy, and re-install `khem.crontab`.
3. Run the sandbox test table, then refund every test order.

### Fix after go-live testing (2026-12-12)

The first live check with test keys found `POST /api/checkout/intent` answering
**500** to everyone, admins included. `src/proxy.ts` excludes `/api` from its
matcher, so Clerk's middleware never ran there and `getAdminActor()` threw. The
local tests had run with the rail off, so the route returned 503 before ever
reaching the admin check.

**Fix:** the payment start is now the Server Action `startOnlinePayment`
(`src/actions/payments.ts` → `src/lib/paymob/start.ts`), a POST to the
checkout page, which the proxy and Clerk cover. The logic and every guard are
unchanged. The API route is gone, which leaves one public endpoint fewer.
**Lesson:** any server code that asks Clerk who the visitor is must not live
under `/api` in this project.

### Second fix (2026-12-12): 502 on the return from Paymob

Sandbox step 3 showed Cloudflare 502 "Host Error". Paymob returns the customer
with ~35 fields appended to `redirection_url` (2 KB+). On a proxied page,
`src/proxy.ts` echoes the full URL in `x-middleware-rewrite` (2,049 characters
measured), and a signed-in visitor also gets Clerk's session cookies, which
pushed the response headers past nginx's default 4 KB proxy buffer.

**Fix:** `redirection_url` is now `/api/paymob/return?order=…[&lang=ar]`. It
sits under `/api`, so the proxy and Clerk skip it, and it answers 303 to
`/checkout/confirmed?order=…[&success=false]` with a short URL (verified
locally: headers ~1.5 KB; Arabic returns to `/ar/…`; malformed orders go home;
it can't be used as an open redirect). Belt and braces: `khem-proxy.inc` now
sets `proxy_buffer_size 16k`. The owner copies it to `/etc/nginx/snippets/` and
reloads nginx.
