# Payment-not-completed and bag-reminder emails

## Goal

Two new customer emails, each sent **once**, on a clock:

1. **Payment not completed.** A card order whose payment never went through is
   cancelled by the house after 30 minutes (`expire_unpaid_orders()`), and the
   customer currently hears **nothing**. They get one letter, 30–45 minutes
   after placing the order. It says nothing was charged and gives one link that
   puts their selection back in the bag.
2. **You left something behind.** A signed-in customer who agreed to marketing
   emails and leaves items in the bag gets one letter **24 hours** after their
   last change to the bag. There is no discount and no false urgency.

The copy and layout follow the mockup
(https://claude.ai/artifact/APxUUQm7KYMeFTaaLG2EUa → "Payment not completed",
"You left something behind"). They are built in today's `luxuryShell()`, so
they look like the other letters until the full redesign lands.

**The return window is 7 days** (`RETURN_WINDOW_DAYS`, 0113). Any line about
returns says seven days.

## Skills read

- `AGENTS.md` §1–2, §5, §6, §8, §9, §10.1–10.2 (identity only on the server;
  public pages read `useKhemSession()`), §12.
- `.agents/skills/supabase/SKILL.md`: RLS on new tables, verify with a query.
- `.agents/skills/clerk`: server-side `auth()` for the bag-save action.
- `node_modules/next/dist/docs/`: Server Actions, route handlers (`nodejs`
  runtime, `force-dynamic`), the same as the existing cron routes.

## Existing code inspected

- `supabase/sql/0051_retire_pending.sql`: `expire_unpaid_orders(older_than_minutes)`
  cancels PROCESSING + UNPAID + CARD orders older than the hold. Returns order
  numbers. It is called by the daily cron **and** by `sweepStaleHolds()` before
  every checkout (`src/actions/checkout.ts`), so it must not send mail itself.
- `src/app/api/cron/sweep-unpaid-orders/route.ts`, `deploy/cron/khem.crontab`:
  the sweep runs daily at 03:00. `reconcile-payments` runs every 10 minutes.
- `src/app/api/cron/order-feedback/route.ts` and `0022_order_feedback.sql`:
  the pattern to copy. A bearer `CRON_SECRET` compared in constant time; a
  `…_awaiting()` function that proposes; a `mark_…()` function that claims
  with `is null` in the update, **before** the send; `MAX_PER_RUN`.
- `src/lib/paymob/settle.ts`, `outcome.ts`: a failed transaction is "ignored".
  The order stays UNPAID until the sweep cancels it.
- `src/components/checkout/CheckoutView.tsx`, `PaymentReturn.tsx`: the bag is
  cleared only after a confirmed payment. The browser that tried to pay still
  has the bag. A different device (the email opened on a phone) does not.
- `src/providers/cart-provider.tsx`: the bag lives in `localStorage` only, as
  `{ productId, quantity }[]` plus gift cards. Its comment already expects
  server persistence ("each mutator becomes a Server Action call").
- `src/providers/session-provider.tsx`: `useKhemSession()` tells a public page
  whether the visitor is signed in, without loading Clerk.
- `0024_customers.sql`, `0032_customer_notifications.sql`:
  `"User"."marketingOptIn"` is the consent, kept in step with the newsletter
  list by the Clerk webhook.
- `0016_checkout.sql`: `"Order"."locale"`, `"customerEmail"`, `"clerkUserId"`.
- `0110_test_mode.sql`: TEST-numbered orders from Desk test mode.
- `src/lib/email/send-order-mail.ts`, `order-templates.ts`, `order-copy.ts`:
  order letter builders. Copy lives in `Record<Locale, …>`.

## Decisions and assumptions

### Payment not completed

1. **Trigger.** A new column `"Order"."holdExpiredAt"`, stamped by
   `expire_unpaid_orders()` when it cancels an order. This is the only way to
   tell "cancelled because nobody paid" from "cancelled by the admin". The
   letter goes only to the first kind.
2. **Who receives it.** Orders with `holdExpiredAt` set, `paymentStatus`
   still UNPAID, `paymentReminderSentAt` null, `holdExpiredAt` within the last
   6 hours. They are **skipped** if the same email has placed any order since
   (paid card, or cash), because that person already succeeded and the letter
   would be confusing. TEST orders are included, so the owner can test this
   with the sandbox.
3. **Timing.** The sweep moves from daily to **every 15 minutes**, and the new
   `payment-reminders` job runs every 15 minutes, offset by 5 minutes. With the
   30-minute hold, the letter arrives **30–50 minutes** after the order was
   placed. The checkout's own sweep can cancel earlier; the letter still waits
   for the next job.
4. **The link puts the bag back.** "Complete your order" goes to
   `/cart?restore=<orderNumber>&sig=<hmac>`. The signature is
   HMAC-SHA256(orderNumber, `ORDER_RESTORE_SECRET`), checked in constant time,
   valid 7 days. The server returns the order's lines (product ids, quantities,
   gift cards), checked against today's catalogue; archived or sold-out
   products are dropped with a quiet note. The client **merges** them into the
   bag: it never replaces what is already there, and a line already present
   keeps the larger quantity. No prices travel in the link.
5. **Cash on delivery** is offered as a second link to `/checkout`. No
   discount, ever: a reminder that pays people to fail a payment teaches them
   to.
6. It is **transactional**: about an order the customer placed. It is sent
   regardless of marketing consent, from the order sender, with no unsubscribe
   link.

### Bag reminder

7. **Server copy of the bag, signed-in customers only.** A new table
   `"SavedBag"`: `clerkUserId` (primary key), `lines` jsonb (same shape and
   limits as `isStoredCart`, gift cards included), `locale`, `updatedAt`,
   `reminderSentAt`. Guests are never stored. Nothing is sent to them, because
   we only know their email if they reached checkout, and that is the
   payment-not-completed case.
8. **Saving.** When `useKhemSession()` says signed in, the cart provider calls
   a Server Action `saveBag(lines, locale)`, debounced by 2 seconds, after any
   change. The action reads the user from `auth()` and never from the input,
   validates with Zod, and upserts. It resets `reminderSentAt` to null only when
   the lines actually changed. An empty bag deletes the row. A successful
   order by that user deletes the row in the same transaction as
   `place_order()`. The bag stays browser-first: if the save fails, the page
   does not notice.
9. **Who receives it.** `updatedAt` is between 24 and 72 hours ago,
   `reminderSentAt` is null, `"User".marketingOptIn = true` and the user is not
   deleted. No order by that `clerkUserId` was placed after `updatedAt`. No bag
   reminder went to this user in the last 14 days. At least one line still
   resolves to a live, in-stock product.
10. **Timing.** The `bag-reminders` job runs **hourly**. The letter arrives
    **24–25 hours** after the last change to the bag. One letter per bag. If
    the customer changes the bag afterwards, it can earn one more, but never
    within 14 days.
11. It is **marketing**: consent-gated, sent from the campaign sender, with
    `List-Unsubscribe` headers (`unsubscribeHeaders()`) and the campaign
    unsubscribe line.
12. **Privacy.** The saved bag holds product ids and gift-card text the customer
    typed. The privacy policy gets one sentence: "If you are signed in, we keep
    your bag on our servers so it follows you between devices." The text goes
    in both languages, in a migration, with owner approval.

### Both

13. Copy is `Record<Locale, …>` in a new `src/lib/email/reminder-copy.ts`,
    English and Arabic, following `arabic-content-rules`. Subjects:
    - payment: "Your payment did not go through. Your selection is saved" /
      «لم تكتمل عملية الدفع، واختيارك محفوظ»
    - bag: "{Product} is still in your bag" / «{Product} ما زال في حقيبتك»
14. Both use the claim-then-send pattern. A letter lost to a provider outage
    is not retried, because a letter sent twice is worse.
15. Neither letter carries a banner (see `prompts/email-banners-admin.md`).
    The payment letter is plain; the bag letter shows the bottle in the
    product row.

## Files likely to change

- `supabase/sql/0115_payment_and_bag_reminders.sql`:
  - `"Order"."holdExpiredAt"` and `"paymentReminderSentAt"`, plus a partial index
  - `expire_unpaid_orders()` stamps `holdExpiredAt`
  - `orders_awaiting_payment_reminder(lim)` and `mark_payment_reminder_sent(id)`
  - the `"SavedBag"` table, RLS on with no grants
  - `save_bag(payload)`, `bags_awaiting_reminder(lim)` and `mark_bag_reminded(id)`
  - `place_order()` deletes the buyer's `SavedBag` row
  - `notify pgrst, 'reload schema'`
  - Numbered after `0114` from the banners prompt. If this task ships first,
    swap the numbers.
- `src/app/api/cron/payment-reminders/route.ts`,
  `src/app/api/cron/bag-reminders/route.ts`: copies of the feedback route's
  guard and loop.
- `deploy/cron/khem.crontab`:
  - sweep `*/15 * * * *`
  - `5,20,35,50 * * * *` payment-reminders
  - `15 * * * *` bag-reminders
- `src/lib/email/reminder-copy.ts`, `src/lib/email/reminder-templates.ts`.
- `src/lib/email/send-reminder-mail.ts`.
- `src/lib/orders/restore-link.ts`: sign and verify.
- `src/actions/bag.ts`: `saveBag()` and `restoreOrderToBag(orderNumber, sig)`.
- `src/providers/cart-provider.tsx`: debounced sync when signed in; a
  `mergeLines()` mutator for the restore.
- `src/app/[locale]/cart/` page: read `restore` and `sig`, call the action,
  merge, and show "Your selection from order KHEM-… is back in your bag."
- `src/docs/hostinger-vps.md`: the two new jobs and the changed sweep schedule.
- `.env.example`: `ORDER_RESTORE_SECRET=` (empty).

## Implementation requirements

- Cron routes: `runtime = "nodejs"`, `force-dynamic`, fail closed without
  `CRON_SECRET`, constant-time token check before any database call,
  `MAX_PER_RUN = 40`, a JSON summary `{ proposed, claimed, sent, skipped }`.
- Each letter is built only from stored data: order lines, live catalogue
  names, prices and photos. Nothing is typed into the letter.
- Restore: refuse with a calm message when the signature is wrong, the link is
  older than 7 days, or the order was since paid. The message: "This link has
  expired. Your bag is as you left it." The bag is never emptied by a restore.
- `saveBag` is rate-limited per user (`rate-limit.ts`) and capped at
  `MAX_STORED_ENTRIES` lines.
- Both letters have a plain-text part, as every letter does.

## Security requirements

- The bag owner comes from `auth()` on the server only. A `clerkUserId` sent
  from the client is never trusted.
- Restore links are HMAC-signed. Without `ORDER_RESTORE_SECRET` the link is not
  rendered, and the letter falls back to "Return to your bag" → `/cart`.
- Cron endpoints refuse without the bearer secret, as in the existing routes.
- `"SavedBag"` is RLS-on with no anon or authenticated grants. Only the
  service-role client on the server touches it.
- Gift-card text from the bag is escaped where it enters HTML.
- The bag reminder is never sent without `marketingOptIn = true` at send time.
  It is checked in the claim query, not earlier.

## Acceptance criteria

- A card order abandoned on Paymob gets exactly one "Payment not completed"
  letter, 30–50 minutes after it was placed. An order the admin cancels by hand
  gets none.
- A customer who abandons and then pays a second order within the hour gets
  none.
- "Complete your order" on another device puts the same bottles, quantities
  and gift cards in the bag. On the original device, the lines merge without
  doubling.
- A signed-in, opted-in customer who leaves the bag untouched for 24 hours gets
  one reminder in the next hour. Nothing is sent to a signed-out visitor, an
  opted-out customer, or someone who ordered in between.
- Running either job twice in a row sends nothing new.
- Arabic customers (by `"Order".locale` / `"SavedBag".locale`) get the Arabic
  letter.
- `tsc`, ESLint and `next build` pass.

## Checks to run

```
npx tsc --noEmit
npm run lint
npm run build
npm run db:migrate    # prints "PostgREST schema cache reload signalled"
npm run db:verify
```

## Manual test steps (after implementation)

**Payment not completed** (local, Paymob sandbox)

1. `npm run dev`. Add Onyx Night to the bag and go to checkout. Choose card and
   pay with the sandbox card number for a failed payment, or close the Paymob
   page.
2. Wait 30 minutes, or for local testing set the hold to 1 minute with
   `HOLD_MINUTES` in `src/actions/checkout.ts`.
3. Run the sweep and the job by hand:
   - `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/sweep-unpaid-orders`
   - then the same for `/api/cron/payment-reminders`
4. The letter arrives. Run the job again: nothing new is sent.
5. Open "Complete your order" in a private window. The bag shows Onyx Night,
   with the message that your selection is back.
6. Cancel another unpaid order by hand in the admin and run the job. No letter
   is sent.

**Bag reminder**

7. Sign in as a customer with marketing emails switched on in
   `/account/preferences`. Add Ivory Temple to the bag.
8. In the SQL editor, set that row's `updatedAt` to 25 hours ago:
   `update "SavedBag" set "updatedAt" = now() - interval '25 hours' where …`.
9. Run `/api/cron/bag-reminders` with the bearer token. The letter arrives,
   with an unsubscribe link.
10. Run it again. Nothing is sent.
11. Switch marketing off, reset `reminderSentAt` and `updatedAt`, and run the
    job. Nothing is sent.
12. Sign out, add a bottle and run the job. No `SavedBag` row exists for a
    guest.

---

## Outcome — Part 1, "Payment not completed" (2026-12-17)

Built on `feat/payment-reminder` (from main @ 544ced2). The bag reminder (part 2)
is **not started**.

**Migration numbering.** This part shipped first, so it took **0114**
(`supabase/sql/0114_payment_reminders.sql`, payment parts only). The bag tables
will get their own file later; the banners prompt moves to the next free
number.

**What changed against the plan**

- Copy lives in `order-copy.ts` (`PAYMENT_REMINDER_COPY`) and the builder in
  `order-templates.ts` (`customerPaymentReminderEmail`), next to the other order
  letters, instead of new `reminder-*.ts` files. They reuse `receiptTable()`.
- The sender is `notifyCustomerOfIncompletePayment()` in `send-order-mail.ts`.
- **Restore merges by product.** A product already in the bag is left
  untouched (no "keep the larger quantity"). On the device that tried to pay,
  the bag still holds the selection, so this avoids doubling it.
- A wrap-only gift (no card text) comes back as a plain bottle; the wrap is
  offered again at checkout.
- The restore notice is a small bottom panel rendered by the cart page itself
  (`BagRestore`, outside `CartView`). Mounted inside CartView, it would remount
  and run twice when an empty bag fills. `/cart` stays prerendered.
- The cash line is text, not a second link: a guest on another device has an
  empty bag until the restore button runs.
- Every refusal of a restore link (bad signature, older than 7 days, order
  since paid, rate limit) shows the same "This link has expired" message, so
  the link cannot be used to probe order numbers.

**Files**

- `supabase/sql/0114_payment_reminders.sql`
- `src/services/orders.ts`:
  - `listOrdersAwaitingPaymentReminder`
  - `markPaymentReminderSent`
  - `getRestorableOrder`
- `src/lib/orders/restore-link.ts`
- `src/actions/bag.ts`: `restoreOrderToBag`
- `src/components/ecommerce/BagRestore.tsx` and `src/app/[locale]/cart/page.tsx`
- `src/lib/i18n/dictionaries/{en,ar}.ts`: `cart.restore`
- `src/lib/email/order-copy.ts`, `order-templates.ts`, `send-order-mail.ts`
- `src/app/api/cron/payment-reminders/route.ts`
- `deploy/cron/khem.crontab`:
  - sweep every 15 minutes
  - payment-reminders at :05, :20, :35 and :50
- `deploy/cron/khem-cron.sh`, `src/docs/hostinger-vps.md`, `.env.example`

**Checked**

- `tsc --noEmit`, ESLint on the changed files and `next build` pass.
- Rendered EN and AR letters from sample data: layout, receipt, RTL.
- Restore links: a valid link passes. These are refused:
  - another order number
  - a tampered signature
  - a link older than 8 days
  - a timestamp from the future
- `db:migrate --dry-run` against production: one pending file (0114).

**Owner steps before it works**

1. Approve applying 0114 to the production database.
2. Add `ORDER_RESTORE_SECRET` (`openssl rand -hex 32`) to `.env.local` and to
   `.env.production` on the VPS.
3. After merge and deploy, on the VPS run:
   `crontab /srv/khem/current/deploy/cron/khem.crontab`

## Outcome — Part 2, "You left something behind" (2026-12-17)

Built on the same branch, after part 1. Migration **0115**
(`supabase/sql/0115_saved_bags.sql`). The banners prompt moves to 0116.

**What changed against the plan**

- **No change to `place_order()`.** The prompt asked `place_order()` to delete
  the saved bag; that would touch checkout. Instead:
  - a paid order empties the bag in the browser, and `BagSync` saves the empty bag;
  - the reminder query skips anyone with an order placed after the bag last
    changed.
- **The row is kept, never deleted.** An empty bag is stored as `[]`, so
  `lastReminderAt` (the 14-day spacing) survives. `reminderSentAt` clears
  whenever the contents change.
- **Only changes are saved.** `BagSync` remembers the first bag it sees while
  signed in and saves only changes after that. Otherwise a laptop with an empty
  bag would wipe the bag the same customer filled on their phone.
- **Who is reachable is decided in SQL.** `bag_owner_reachable()` is used by
  both the proposer and the claim. It requires:
  - `marketingOptIn`
  - an Inner Circle row with status SUBSCRIBED (its token is the unsubscribe
    link, which works at `/unsubscribe` and `/api/unsubscribe`)
  - not suppressed
  - not deleted
- **The email button restores the bag on any device.** It is a signed
  `/cart?bag=<SavedBag.id>` link (random id; the Clerk id never travels). The
  signer now takes a kind (`order` | `bag`), so a signature for one can't be
  replayed as the other.
- **No prices in the email.** A sale may have started or ended; the bag page
  shows today's price. Products that can't be bought are left out. If nothing
  is left, the claim stands and no email goes out.
- **Restore action renamed.** One action, `restoreToBag({ kind, ref, t, sig })`,
  replaces `restoreOrderToBag`.

**Files**

- `supabase/sql/0115_saved_bags.sql`
- `src/services/saved-bags.ts`
- `src/actions/bag.ts`: `saveBag`, `restoreToBag`
- `src/components/ecommerce/BagSync.tsx`, mounted in `app/[locale]/layout.tsx`
- `src/components/ecommerce/BagRestore.tsx`: now also handles `bag`
- `src/lib/orders/restore-link.ts`: kinds
- `src/lib/email/bag-reminder-mail.ts`
- `src/app/api/cron/bag-reminders/route.ts`
- crontab hourly at :15; wrapper; runbook
- dictionaries: `cart.restore.bagDone`

**Checked**

- `tsc`, ESLint on the changed files and `next build` pass.
- One build printed transient Supabase "fetch failed" lines during static
  generation. The re-run was clean.
- Rendered EN and AR emails with a real Cloudinary thumbnail.

**Open — owner**

1. Approve applying 0114 and 0115 to production.
2. Privacy policy: add one sentence (EN and AR) before deploy. The proposed
   text is in the chat.
3. Set `ORDER_RESTORE_SECRET`, deploy, then reload the crontab.

## Applied to production (2026-12-17, owner approved)

- 0114, 0115 and 0116 applied with `npm run db:migrate`; PostgREST reload
  signalled. Both proposer functions answer (0 due), `"SavedBag"` exists, and
  the privacy policy carries the new item and row in EN + AR exactly once.
- 0115 gained a trigger before it was applied: closing an account
  (`"User"."deletedAt"` set) deletes the saved bag. This keeps the privacy
  line "until you empty it or close your account" true.
- 0116: privacy policy, "What We Collect" plus one item, "How Long We Keep It"
  plus one row, EN + AR. Additive and guarded.
- `/account/preferences` switch text now mentions the bag reminder. In
  Arabic the owner chose «أخبار العطور الجديدة» over «أخبار التركيبات الجديدة».
- The banners prompt moves to 0117.

## Change — bag reminder for every account holder (owner, 2026-12-17)

The owner widened the audience: any signed-in customer with an account, not
only Inner Circle members. Migration **0117**
(`0117_bag_reminder_all_accounts.sql`):

- `bag_owner_reachable()` now sends unless the customer has said no:
  - address suppressed
  - an UNSUBSCRIBED Inner Circle row (by address or Clerk id)
  - account closed
- Each `"SavedBag"` carries its own `unsubscribeToken`.
  `unsubscribe_by_bag_token()` suppresses the address and leaves the list, like
  a campaign unsubscribe. `unsubscribeByToken()` tries it third, so
  `/unsubscribe` and one-click `/api/unsubscribe` both work.
- `bag_reminder_recipient()` no longer requires a list row.
- The email footer explains why the customer received it (they have an account
  and left something in the bag) instead of using the Inner Circle line.
- The privacy line from 0116 is rewritten so it no longer says "if you have
  agreed". Guarded exact-match replace, EN + AR.
- The banners prompt moves to **0118**.

Status: committed. **0117 is not applied yet.** The auto-apply was blocked by
a permission check; the owner runs it.
