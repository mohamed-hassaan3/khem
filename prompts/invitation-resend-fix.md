# Admin invitations — "Clerk refused the invitation" on a second send

## Goal

Inviting an address that already has a KHEM account shows the generic
"Clerk refused the invitation. Please try again." Retrying never helps, and the
toast hides the real reason. Make that case readable, make unknown refusals
easy to diagnose, and stop "Send again" from withdrawing a working invitation
when the new one is then refused.

## Skills read

- `.agents/skills/clerk` (backend invitations / users API)
- Verified in `node_modules/@clerk/backend/dist/api/endpoints/`:
  `InvitationApi.createInvitation` (`ignoreExisting`, `notify`),
  `UserApi.getUserList({ emailAddress: string[] })`.

## Existing code inspected

- `src/actions/admin/invitations.ts` — `inviteCustomer`, `withdrawInvitation`, `resendInvitation`
- `src/services/admin/invitations.ts` — `listInvitations`
- `src/components/admin/InvitationList.tsx`, `InviteCustomerForm.tsx`
- `src/schemas/invitations.ts`

## Findings (reproduced against the dev Clerk instance, read-only probes)

1. **Wrong error code.** Clerk returns `form_identifier_exists` ("That email
   address is taken") for an address that already has an account. The action
   maps `duplicate_record` (correct, pending invitation) and
   `identifier_already_signed_up`, a code Clerk does not send. So the
   registered-address case falls through to the generic "please try again".
2. **Blind logging.** The log has only the code, which was `unknown`-shaped for
   anything off the map; Clerk's message is dropped, so other refusals
   (rate limit, redirect URL not allowed, quota) cannot be diagnosed.
3. **"Send again" loses the invitation on failure.** `resendInvitation` revokes
   first and creates second. If the create is refused (address now registered,
   rate limit, Clerk outage), the old, still-valid invitation is already gone,
   and the admin sees only a generic error.

## Decisions

- Keep `ignoreExisting` at its default (`false`) — the guard against inviting
  existing customers stays.
- Re-sending a pending invitation still needs revoke → create (Clerk refuses a
  second pending invitation for the same address). The risk window shrinks: check
  for an existing account **before** revoking, and refuse without touching the
  old invitation.
- No storage, no schema, no UI layout change.

## Files likely to change

- `src/actions/admin/invitations.ts` (only file)

## Implementation requirements

1. `clerkErrorCode` → `clerkError(cause)` returning `{ code, message }` from
   `errors[0]` (`code`, `long_message ?? message`).
2. In `inviteCustomer`:
   - `form_identifier_exists` → "That address already has a KHEM account." with
     field error "Already registered."
   - `duplicate_record` → "That address already has a pending invitation." with
     field error "Already invited." (Send again / Withdraw live in the list below.)
   - Remove `identifier_already_signed_up`.
   - Any other code → `Clerk refused the invitation: <Clerk message>` (admin-only
     reader; the message is Clerk's, not the address), falling back to the
     current sentence when there is no message.
   - Log code + message with any email address redacted
     (`/[^\s@]+@[^\s@]+/g → "<email>"`), since `long_message` can quote it.
3. In `resendInvitation`, before revoking: `clerk.users.getUserList({ emailAddress: [email], limit: 1 })`;
   if a user exists, return "That address already has a KHEM account, so there
   is nothing to send again. You can withdraw the invitation." and revoke nothing.
   If the lookup itself fails, continue as today (do not block the resend on it).
4. `requireAdmin()` stays the first statement of every action.

## Security requirements

- Never log the address (redact Clerk messages before logging).
- No new inputs; schemas unchanged.

## Acceptance criteria

- Inviting a registered address → "That address already has a KHEM account."
- Inviting an address with a pending invitation → "…already has a pending invitation."
- A first invitation to a new address still sends the letter.
- "Send again" on a pending invitation still works for a new address, and for a
  registered address it refuses without withdrawing the invitation.
- `npx tsc --noEmit` and `npx eslint src/actions/admin/invitations.ts` clean.

## Checks to run

- `npx tsc --noEmit`
- `npx eslint src/actions/admin/invitations.ts`

## Manual test steps

1. `npm run dev`, sign in as the test admin, open `/admin/customers/invitations`.
2. Invite your own (admin) address → expect "That address already has a KHEM account."
3. Invite the address already listed as Waiting → expect "…already has a pending invitation."
4. Invite a fresh address you control → "Invitation sent."; letter arrives; row shows Waiting.
5. Press "Send again" on that row → "Invitation sent again."; a second letter arrives; the old row
   becomes Withdrawn, a new Waiting row appears.
6. Watch the terminal: refusal lines show the code and Clerk's message with `<email>` in place of addresses.

## Outcome (2026-12-09)

Implemented in `src/actions/admin/invitations.ts`. Pending-invitation wording
became "That address already has a pending invitation. It is in the list
below." (a registered row has no Send again button, so "send it again" misled).

Tested live on `localhost:3000`, signed in as the test admin, Clerk test instance:

| Case | Result |
| --- | --- |
| Invite a registered address | "That address already has a KHEM account." ✅ |
| Invite an address with a pending invitation | "…already has a pending invitation…" ✅ |
| Invite a new address (`delivered@resend.dev`) | Pending in Clerk, letter accepted by Resend ✅ |
| Send again on it | New pending invitation, old one replaced ✅ |
| Resend guard lookup (`users.getUserList`) | 1 for a registered user (any case), 0 for a new address ✅ |
| Withdraw | Test invitation revoked; Clerk back to its prior state ✅ |

`npx tsc --noEmit` and ESLint clean.

Note: "Already has an account" in the list comes from the local database, which
in `.env.local` is production, while local Clerk is the test instance. So locally
a row can say "has an account" while Clerk has no such user. On the live site
both sides are production and agree.
