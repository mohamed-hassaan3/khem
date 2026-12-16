# Paymob — setup, testing and go-live

Online payments (card and mobile wallet) go through **Paymob**, on Paymob's own
secure page. The design and the reasons are in `prompts/paymob-payments.md`.
Cash on delivery is unaffected by everything here.

**Never paste a Paymob key into a chat, an email, a ticket or git.** Keys go in
one place only: `/srv/khem/shared/.env.production` on the server.

---

## How it works (one minute)

1. A customer chooses **Card or Mobile Wallet** at checkout. The order is
   created and its stock reserved (30 minutes).
2. The site asks Paymob for a payment for **exactly the order's total** (read
   from the database, never from the browser) and sends the customer to
   Paymob's page. Card numbers and 3-D Secure happen there, never on our site.
3. Paymob tells our server the result (`/api/webhooks/paymob`), signed with your
   HMAC secret. **Only that signed message can mark an order PAID**, and only if
   the amount and currency match the order. The customer email goes out once.
4. The customer comes back to the confirmation page, which waits for that
   confirmation. If payment didn't complete, they can try again or return to
   their bag.
5. Safety nets: every 10 minutes the server asks Paymob about unpaid card orders
   (a lost message still settles), and before the nightly sweep cancels an
   unpaid order it checks Paymob one last time.
6. Refunds: the admin order page has **Refund via Paymob**. It refunds at Paymob,
   confirms the refund with Paymob, and only then marks the order Refunded
   (restock + customer email). The desk can't mark a Paymob order Refunded by
   hand, since that would tell the customer money came back when it hadn't.

**Test keys vs live keys.** With test keys, only you (signed in as an admin) see
the card option on the real site: a private sandbox. Customers keep seeing cash
on delivery. With live keys, everyone sees it.

---

## Part 1 — Test mode (no bank account needed)

### 1. Paymob dashboard

1. Sign up at **paymob.com** (Egypt) and log in to the dashboard.
2. Switch the dashboard to **Test mode** (toggle in the dashboard).
3. **Settings → API Keys.** You need four values:
   - **Secret Key** (contains `_test_`)
   - **Public Key** (contains `_test_`)
   - **API Key**
   - **HMAC Secret**
4. **Settings → Payment Integrations.** Note the **Integration ID** (a number)
   of the **test** **Card** integration, and of the **test** **Mobile Wallet**
   integration if you want wallets.
5. In each of those integrations, if there are callback fields, set:
   - Transaction processed callback: `https://khemperfumes.com/api/webhooks/paymob`
   - Transaction response callback: `https://khemperfumes.com/api/paymob/return`

   (The site also sends these with every payment; setting them here is a backup.)

### 2. Database (before deploying)

In the Supabase **SQL Editor**, paste and run the whole of
`supabase/sql/0088_paymob_payments.sql`, then run:

```sql
notify pgrst, 'reload schema';
```

Check with the verify queries at the bottom of the file (5 columns, 3 functions).
**This must be done before the deploy**: the new code reads these columns.

### 3. Server settings

SSH in as `khem` and edit `/srv/khem/shared/.env.production`:

```
PAYMOB_SECRET_KEY=<test secret key>
PAYMOB_HMAC_SECRET=<hmac secret>
PAYMOB_API_KEY=<api key>
PAYMOB_PUBLIC_KEY=<test public key>
PAYMOB_INTEGRATION_ID_CARD=<test card integration id>
PAYMOB_INTEGRATION_ID_WALLET=<test wallet integration id, or leave empty>
PAYMOB_PAYMENT_ENABLED=true
```

Delete any old `STRIPE_*` lines. Then deploy, and re-install the cron schedule
(it gained the 10-minute reconciliation job):

```bash
ssh khem@179.67.202.31 /srv/khem/current/deploy/deploy.sh
ssh khem@179.67.202.31 crontab /srv/khem/current/deploy/cron/khem.crontab
```

(All Paymob values are read at runtime, so a later key change only needs
`pm2 reload khem`. The first time, the deploy is needed for the new code.)

### 4. Sandbox test (signed in as admin, on khemperfumes.com)

Paymob's test cards (expiry **01/39**, CVV **123**, name **Test Account**):
- Mastercard `5123456789012346`
- Visa `4111111111111111`
- Test wallet: number `01010101010`, MPIN and OTP `123456`

| # | Do this | Expect |
|---|---|---|
| 1 | Sign in as admin → add a perfume → checkout → **Card or Mobile Wallet** → place order | You're taken to Paymob's page (accept.paymob.com) |
| 2 | Pay with the Mastercard test card; complete 3-D Secure | Back on the confirmation page: "Confirming your payment", then the usual thank-you within seconds. Your bag is empty |
| 3 | Admin → Orders → that order | **Paid**, with "Paymob transaction (test)" and the id. One confirmation email |
| 4 | Repeat 1–3 with the **test wallet** | Same |
| 5 | Place a card order, then on Paymob's page go back / close it | The order stays unpaid. The confirmation page offers **Try Payment Again** in that tab. If you leave it, the nightly sweep cancels and restocks it |
| 6 | Sign out (or open a private window) → checkout | Only **Cash on Delivery** is offered |
| 7 | On a paid test order: **Refund … via Paymob** → Confirm | "Refunded through Paymob". The order is Refunded, stock is back, the refund email is sent; Paymob's test dashboard shows the refund |
| 8 | `curl -s -X POST https://khemperfumes.com/api/webhooks/paymob -H 'content-type: application/json' -d '{"type":"TRANSACTION","obj":{}}'` | `{"error":"signature"}` with status 401 |

**Refund every test order (step 7)** when you're done: refunded and cancelled
orders are left out of finance, so test orders never count as revenue.

If step 2 leaves the order unpaid for more than a minute, run
`pm2 logs khem --lines 50` on the server and look for `[paymob]`:
- `signature mismatch` → the HMAC secret is wrong (re-copy it, redeploy).
- `ALERT … amount mismatch` → tell the developer.

The 10-minute reconciliation settles a lost callback either way.

---

## Part 2 — Going live (after registration and the bank account)

1. Complete Paymob's merchant activation: commercial registry, tax card, owner
   ID, and the **bank account** for settlements. Paymob reviews it and enables
   **Live mode**.
2. In the dashboard, switch to **Live mode** and copy the **live** Secret Key,
   Public Key, API Key, HMAC Secret, and the **live** Card / Wallet integration
   ids. Set the callback URLs on the live integrations as in step 1.5.
3. Replace the seven values in `/srv/khem/shared/.env.production` with the live
   ones, keeping `PAYMOB_PAYMENT_ENABLED=true`. **The secret and public key must
   both be live**: a mixed pair switches payments off by itself (logged as
   `[paymob] key modes disagree`).
4. Restart the app (`pm2 reload khem`) or deploy. Card/wallet now appears for
   **every** customer.
5. Make one small real purchase yourself, then refund it from the admin.

No code changes at any point.

---

## Part 3 — Testing after launch (Desk test mode)

Desk → Settings → **Test mode** makes the orders *you* place at checkout,
signed in as an admin, into TEST orders (`TEST-2027-0001`…): their own numbers,
never in Sales/Finance/Today, removed with **Delete test orders** (stock, codes
and points come back). Customers are never affected.

Before launch, TEST orders pay by card with the test keys you already have.
After launch, to keep card testing, keep your **test** keys too, under new names
in `/srv/khem/shared/.env.production`:

```
PAYMOB_SANDBOX_SECRET_KEY=<test secret key>
PAYMOB_SANDBOX_PUBLIC_KEY=<test public key>
PAYMOB_SANDBOX_HMAC_SECRET=<test HMAC secret>
PAYMOB_SANDBOX_API_KEY=<test API key>
PAYMOB_SANDBOX_INTEGRATION_ID_CARD=<test card integration id>
PAYMOB_SANDBOX_INTEGRATION_ID_WALLET=<test wallet integration id>
```

Then `pm2 reload khem`. Settings → Test mode then says "Card payments on TEST
orders go to the Paymob sandbox". Without them, TEST orders can still be paid
in cash. Safety: live keys in these slots are refused, and a payment is only
applied when its (signed) integration id belongs to the order's own keys — a
sandbox payment can never mark a real order paid.

## Operating it

- **Turn online payments off instantly:** set `PAYMOB_PAYMENT_ENABLED=` (empty)
  and run `pm2 reload khem`. Cash on delivery keeps working, and payments
  already in flight still settle.
- **Rotate a key** (if one was ever exposed): rotate it in the Paymob dashboard,
  update the env file, `pm2 reload khem`. For the HMAC secret, do it at a quiet
  moment: callbacks signed with the old secret get 401 until Paymob retries, and
  reconciliation catches up within 10 minutes.
- **Logs:** `pm2 logs khem | grep paymob`. Callbacks, settlements and refunds
  are logged by order number and transaction id, never with card or customer
  details.
- **Later additions** (all through the same code; each needs only its integration
  id plus one real-payment check, because Paymob has no sandbox for them): kiosk
  cash codes, ValU/Souhoola installments, Apple Pay / Google Pay.
