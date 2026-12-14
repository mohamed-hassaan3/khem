# Inviting a customer with a welcome voucher

How to invite someone to open a KHEM account so that, when they sign up, a
discount is waiting for them in their profile.

**The idea in one line:** an invitation does not carry a discount. The reward is
the **welcome offer**, a discount that every new account receives
automatically, whether the person signed up alone or accepted your invitation.

---

## 1. Set up the welcome discount (once)

**Admin → Discounts** → create a discount, or open an existing one:

1. Tick **By invitation only**. Only accounts that were given the code can use
   it, so the code is useless if it leaks.
2. Tick **Use as the welcome offer**. Only one discount can hold this; ticking
   it removes the flag from the discount that held it before.
3. Check that it is **Active** and that today falls between its **start** and
   **end** dates.

Nothing else is required, and no deploy is needed. The welcome offer is stored
in the database (`discounts."isWelcome"`), not in code.

## 2. Send the invitation

**Admin → Customers → Invitations**

1. Enter the person's **email**.
2. Choose the **language** (English or العربية). The invitation email and the
   welcome email are both written in it.
3. Click **Send Invitation**.

The **Sent** list below the form shows every invitation and its status.
Shortcut: a walk-in customer's **Invite** link opens this page with their email
already filled in.

## 3. What the customer experiences

1. They receive KHEM's invitation email and click to accept it.
2. They create their account.
3. They receive the **welcome email**, which names their voucher code.
4. The voucher is in **Account → Vouchers** (`/account/vouchers`), ready to use
   at checkout.

## 4. What happens behind the scenes

- Accepting the invitation creates the user in Clerk, and Clerk sends
  `user.created` to `/api/webhooks/clerk` (`src/app/api/webhooks/clerk/route.ts`).
- The webhook calls `claim_welcome()`. It was introduced in
  `supabase/sql/0030_welcome.sql`, and the version that runs today is in
  `supabase/sql/0059_rewards.sql`. In one transaction, it:
  - marks the account as welcomed (`"User"."welcomedAt"`), so nobody is
    welcomed twice even if Clerk retries the webhook;
  - writes a **grant** of the welcome discount for that customer, so the code
    in the email is one that works at checkout. The grant lasts **60 days**, or
    until the discount's own end date if that comes first.
- The welcome email is then sent. If sending fails, the claim is released and
  Clerk's retry tries again.

---

## Troubleshooting

| What you see | Why | What to do |
| :--- | :--- | :--- |
| Welcome email arrived, but no voucher | No discount is flagged as the welcome offer, or the flagged one is inactive or outside its dates | Fix it in Admin → Discounts. This only affects people who sign up afterwards (see the next row for anyone already affected). |
| The invited person already had an account | They were welcomed when they first signed up, so the invitation can never be accepted. The Sent list marks it. | Give them the code by hand (next section). |
| The invitation never arrived | Resend could not deliver it. Admin → Invitations shows a red note under the address: **bounced** (the inbox refused it) or **blocked by Resend** (the address is on Resend's suppression list after an earlier bounce or spam report) | Blocked: remove the address in Resend → Suppressions, then **Send again**. Bounced: check the address with the customer. Background: `prompts/email-delivery-alerts.md` |
| The voucher stopped working | Welcome vouchers last 60 days, or until the discount's end date if that comes first | Give a fresh code by hand (next section) |
| Nothing at all after sign-up (no email, no voucher) | The Clerk webhook did not reach the site | Check in the Clerk dashboard that the webhook endpoint is set for `user.created` and that the signing secret matches the server's env. |

## Giving a code to one specific person by hand

For an existing customer, or for any invitation-only code that is not the
welcome offer:

**Admin → Discounts → open the code** → use the **invite an address** form
(`src/components/admin/DiscountGrantForm.tsx`). The code then appears in that
customer's **Account → Vouchers**. You can withdraw the grant from the same
place.

---

### Files involved

- `src/app/[locale]/admin/customers/invitations/page.tsx`: the Invitations page
- `src/components/admin/InviteCustomerForm.tsx` and `src/actions/admin/invitations.ts`: sending
- `src/components/admin/DiscountForm.tsx`: the *Use as the welcome offer* toggle
- `src/app/api/webhooks/clerk/route.ts`: the sign-up webhook
- `supabase/sql/0030_welcome.sql`: `claim_welcome()`, first version; the
  current one is in `supabase/sql/0059_rewards.sql`
- `src/app/api/webhooks/resend/route.ts`: delivery problems shown in Invitations
- `src/app/[locale]/account/vouchers/page.tsx`: where the customer sees the voucher
