# Email delivery alerts — see a bounced or blocked address in the admin

## Goal

When an email from KHEM can't reach someone, show it in the admin without anyone
having to report it.

On 2026-12-14 the owner sent four invitations to an Outlook address and none
arrived. The admin showed "Sent" each time. Resend's log showed **suppressed**:
the address had been on Resend's suppression list since before 19 November,
after an earlier bounce or spam report. The site never learns what happens to a
message after Resend accepts it. This feature closes that gap.

## Skills read

- `AGENTS.md`: workflow, §6 stack, §9 migrations (applied by hand, then PostgREST
  reload), §10.1 admin gate, §12 checklist.
- `node_modules/next/dist/docs/` (route handlers) for the webhook route.
- No listed skill covers Resend. Facts come from the installed SDK's types
  (`node_modules/resend/dist/index.d.mts`, resend **6.20.0**):
  - `resend.webhooks.verify({ payload, headers: { id, timestamp, signature }, webhookSecret })`
    returns a typed `WebhookEventPayload` and throws on a bad signature.
  - Events include `email.bounced` (`data.bounce: { type, subType, message }`),
    `email.complained`, `email.suppressed` (`data.suppressed: { type, message }`),
    `email.failed` (`data.failed.reason`), `email.delivered` and
    `suppression.removed` (`data: { email, origin }`).
  - Every email event carries `data.email_id`, `data.to[]`, `data.subject`
    and `created_at`.

## Existing code inspected

- `src/lib/email/client.ts`: the lazy Resend client, `getEmailClient()`.
- `src/actions/admin/invitations.ts`: sends KHEM's own invitation email through
  Resend (Clerk `notify: false`). It reports "sent" as soon as Resend accepts the
  message.
- `src/services/admin/invitations.ts`: invitations come from Clerk's list.
  There is no local table.
- `src/components/admin/InvitationList.tsx` and
  `app/[locale]/admin/customers/invitations/page.tsx`: the Sent list.
- `app/[locale]/admin/customers/[id]/page.tsx`: the customer page; the email
  is shown at around line 471.
- `src/app/api/webhooks/clerk/route.ts` and `src/app/api/webhooks/paymob/route.ts`:
  the webhook patterns this follows:
  - raw body
  - a 64 KB cap
  - a missing secret returns 500 and is never treated as a bypass
  - no personal data in logs
  - `/api` is outside the proxy matcher
- `supabase/sql/0103_*`: migration style. The latest migration is `0104`.

## Decisions

1. **One record per address, not per message.** A new table,
   `"EmailDeliveryIssue"`, keyed by the lowercased address, holds the latest
   problem:
   - its kind: `bounced`, `suppressed`, `complained` or `failed`
   - a short reason
   - the subject of the email that failed
   - Resend's email id
   - when it happened

   Keying by address means the warning covers every kind of email: invitation,
   welcome, order and campaign.
2. **Problems clear themselves.**
   - An `email.delivered` to that address deletes the record.
   - So does a `suppression.removed`: when the owner removes the address from
     Resend's suppression list, the warning disappears.
   - A later event only replaces an earlier one, so retries or out-of-order
     deliveries can't bring back a cleared problem.
3. **Only delivery events are subscribed:** bounced, complained, suppressed,
   failed, delivered and suppression.removed. Opens and clicks are **not**
   subscribed. They aren't needed here, they add traffic, and they amount to
   tracking customers.
4. **Nothing is sent automatically.**
   - A warning never resends, unsubscribes or changes an order.
   - The person deciding is the admin, and the actions remain Resend's dashboard
     plus the existing **Send again** button.
   - A spam complaint isn't turned into a newsletter unsubscribe here, because
     Resend already stops sending to that address.
5. **Only admins see it**, on the two pages where it helps:
   - **Admin → Customers → Invitations:** a small badge on the row, for example
     "Bounced" or "Blocked by Resend", with the reason and what to do.
   - **Admin → Customers → [customer]:** the same notice next to their email.

   No customer-facing change.
6. **Problems from before this goes live aren't imported.** The webhook only
   sees new events. A known case: the bounced Outlook address from
   23 November. If the owner wants the backlog, a one-off import from Resend's
   suppression list can follow as a separate task.

## Files likely to change

| File | Change |
|---|---|
| `supabase/sql/0105_email_delivery_issues.sql` | **New.** The table, RLS on with no policies, `revoke all` from `anon` and `authenticated` (as 0024 does). Also `record_email_delivery_event(...)`, `security definer`, which upserts or clears on the newer-wins rule; `revoke` from public. Verify queries at the bottom. Applied by hand by the owner, then `notify pgrst, 'reload schema';` |
| `src/app/api/webhooks/resend/route.ts` | **New.** POST only: 64 KB cap, raw text body, `svix-id`/`svix-timestamp`/`svix-signature` headers, `resend.webhooks.verify`. A missing secret → 500; a bad signature → 401. Known events go to the RPC; anything else → 200 and is ignored. A database failure → 500, so Resend retries |
| `src/services/admin/email-delivery.ts` | **New.** `server-only`. `getDeliveryIssues(emails[])` returns a map by address; `getDeliveryIssue(email)` returns one |
| `src/schemas/db/email-delivery.ts` | **New.** Zod schema for a row read back |
| `src/components/admin/DeliveryIssueBadge.tsx` | **New.** Small server-renderable badge plus notice, in the admin's existing tokens |
| `src/components/admin/InvitationList.tsx` | Show the badge on affected rows |
| `app/[locale]/admin/customers/invitations/page.tsx` | Load the issues for the listed addresses (one query) |
| `app/[locale]/admin/customers/[id]/page.tsx` | Show the notice next to the email |
| `.env.example`, `deploy/env.production.example` | `RESEND_WEBHOOK_SECRET=` (empty) |
| `src/docs/invite-customer-welcome-voucher.md` | Troubleshooting row about the new badge |

The file paths follow the actual structure (`src/…`, `app/[locale]/…`), not the
older tree in AGENTS.md §7.

## Implementation requirements

- **Verify the signature before anything else** reads the body. Read the body as
  text once and pass that same text to `verify`. Never parse it and
  re-serialise it.
- Addresses are lowercased and trimmed. Only `data.to` addresses are recorded,
  and at most 5 per event.
- The stored reason is short and comes from Resend's own fields, never message
  content:
  - bounces: `bounce.type` / `bounce.subType`
  - suppressions: `suppressed.type`
  - failures: `failed.reason`

  Each is capped at 200 characters.
- Subjects are capped at 150 characters. Only the subject of KHEM's own email is
  stored.
- Logs show the event type and Resend's email id only, **never** an address or a
  subject. This is the repo's existing rule.
- The admin pages degrade gracefully: if the table is unreadable (migration not
  applied yet, or a stale cache), the pages render exactly as today, without the
  badge, and log one line.
- Strict TypeScript, no `any`. The event union is narrowed on `type`.

## Security requirements

- The route is public, and its signature check is its only authentication.
  `RESEND_WEBHOOK_SECRET` is read on every call. If it's unset, the route
  answers 500 and writes nothing.
- The svix timestamp tolerance is enforced by `verify`, which blocks replays.
- The 64 KB body cap is checked before verifying.
- The table is unreachable through the public API: RLS is on, there are no
  policies, and nothing is granted to `anon` or `authenticated`. Only the
  service role can reach it, through the RPC.
- Reads are done only by admin pages, behind `requireAdmin()`, which is already
  in the admin layout. No new Server Action is added. If one were added, it
  would need `requireAdmin()` as its first line.
- No customer-facing output changes.

## Acceptance criteria

1. An unsigned or badly signed POST to `/api/webhooks/resend` → **401**, and
   nothing is written.
2. With no secret configured → **500**, and nothing is written.
3. A body over 64 KB → **413**.
4. A signed `email.bounced` (or `suppressed`, `complained`, `failed`) to an
   address puts the badge on that address in Invitations and on the customer's
   page.
5. A later signed `email.delivered` or `suppression.removed` for that address
   removes the badge. An older event arriving afterwards doesn't bring it back.
6. Pages render normally with no issues, and also when the table is missing.
7. tsc, eslint and all unit tests pass, plus new tests for event → action
   mapping, the newer-wins rule and address normalisation. `next build`
   succeeds.

## Checks to run

- `npx tsc --noEmit -p .`
- `npx eslint` on the changed files
- `npx tsx --test scripts/*.test.ts`
- `npx next build`
- Locally, sign test events with the `svix` signing scheme and a throwaway
  secret, then POST them to the dev server:
  - valid → 200
  - tampered → 401
  - no secret → 500
  - oversize → 413

  Use the local database only if `.env.local` points at a non-production
  project. Otherwise test the mapping in unit tests and leave the write to the
  live test below.

## Manual steps for the owner after implementation

1. **Database:** Supabase SQL Editor → run all of
   `supabase/sql/0105_email_delivery_issues.sql`, then
   `notify pgrst, 'reload schema';`. Run the verify queries at the bottom of the
   file and expect 1 table and 1 function.
2. **Merge and deploy** the branch.
3. **Resend dashboard → Webhooks → Add endpoint**
   - URL: `https://khemperfumes.com/api/webhooks/resend`
   - Events: `email.bounced`, `email.complained`, `email.suppressed`,
     `email.failed`, `email.delivered`, `suppression.removed`
   - Save, then copy the **Signing secret** (starts with `whsec_`).
4. **VPS:** add `RESEND_WEBHOOK_SECRET=<signing secret>` to
   `/srv/khem/shared/.env.production`, then `pm2 reload khem`. Don't paste the
   secret into chat.
5. **Test:**
   - In Admin → Invitations, invite `bounced@resend.dev`. This is Resend's
     official test address, and it always bounces.
   - Within about a minute, its row should show **Bounced**.
   - Resend → Webhooks should show the delivery as **200**.
   - Withdraw that invitation afterwards.
6. **Clearing:** invite `delivered@resend.dev`. No badge should appear.
7. **From now on:** when an address shows **Blocked by Resend**, remove it from
   Resend's suppression list. The badge clears itself, and then you can use
   **Send again**.

---

## Outcome (2026-12-14)

Built as planned on `feat/email-delivery-alerts`.

**Differences from the plan:**
- **The note is a single line of text, not a separate badge.** It's
  `DeliveryIssueNote`, shown under the address. In Invitations it shows on
  every row except withdrawn ones.
- **A cleared problem keeps its row**, with `kind = null`. Its `lastEventAt`
  still orders events, so a late, older bounce can't reappear after a newer
  delivery cleared it.
- **The welcome-voucher guide wasn't edited.** `src/docs/invite-customer-welcome-voucher.md`
  is still untracked in the main checkout, written by another session.

**Checks:**
- tsc: clean.
- eslint (changed files): clean.
- Unit tests: 147/147, run with `npx tsx --conditions react-server --test scripts/*.test.ts`.
  `merchant-feed.test.ts` needs that condition; that's unrelated to this
  change. 8 of the 147 tests are new.
- `next build`: OK.
- Local webhook probes:

  | Request | Response |
  |---|---|
  | No secret | 500 |
  | Unsigned | 401 |
  | Tampered body | 401 |
  | 70 KB body | 413 |
  | Signed `email.opened` | 200, ignored |
  | Signed `email.bounced`, before the migration | 500 (function not found), so Resend retries |

  Logs contain no addresses.

**Order for the owner:** apply 0105 and reload the schema cache, then
deploy, then add the webhook and the secret. If the SQL comes after the deploy,
events in between answer 500, and Resend retries them.
