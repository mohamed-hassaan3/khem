# Stage 3 — People list and profile

Part of `prompts/admin-people-and-benefits.md`. Owner: "go" (2026-12-15).
Decisions used: newsletter-only people appear in People; newsletter status is
read from both records (merge later); spend shows **paid** money with unpaid
open orders shown apart as "awaiting" (recommended to the owner 2026-12-15).

## Database (applied to production 2026-12-15)

`supabase/sql/0107_people_directory.sql` — read only, service role only
(verified: the publishable key is refused on the view and both functions).

- `people_directory` view: `customer_directory` + newsletter row (by lower
  email) + paid / awaiting money + private codes held + last activity; plus one
  row per address that is only on the newsletter or only holds a code
  (`id = sub:<subscriber id>` or `sub:code:<email>`).
- `people_summary(search, filter, sort, limit, offset)`, `people_counts()`.
- No existing view or function changed; `customer_directory` (used by
  campaigns and the CSV export) is untouched.

## App

- `src/types/people.ts`, `src/schemas/db/people.ts`,
  `src/services/admin/people.ts` (list, counts, person, codes, campaigns).
- `admin/customers/page.tsx` — one list, chips with counts (Everyone,
  Customers, Registered, Guests, On newsletter, Newsletter only, Holds a code,
  Account no order), columns Person · Customer · Account (Registered / Invited
  from Clerk / Guest) · Newsletter · Codes · Paid (+ awaiting) · Last activity.
  Old `?account=walkin|guest|registered` links still work.
- `admin/customers/[id]/page.tsx` — chips, action bar (Invite to open an
  account, Phone order prefilled, Copy email / phone), tabs Overview (figures,
  history, contact, newsletter from both records, addresses), Orders, Perks
  (private codes, points + adjuster, Discovery credits), Messages (invitation,
  delivery issues, campaign letters).
- `OrderForm` / `orders/new` accept `?name=&email=&phone=` prefill.
- `AdminCopyButton` (Desk style).

"Give a code" is Stage 4.

## Manual test

1. People → 12 people, chips show counts; "Newsletter only" = 4.
2. Open Mohamed Ashrf (guest) → Invite / Phone order / Copy; Phone order
   opens with his details filled in (do not save on the live DB).
3. Open acevedoivan → Perks shows WELCOME20 "Ready to use".
4. Phone width: action buttons wrap, tabs wrap.
