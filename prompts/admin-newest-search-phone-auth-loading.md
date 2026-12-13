# Admin newest-first, search keystrokes, profile phone, auth card loading

Four owner requests, done as four small commits on one branch.

## Goal

1. **Customers newest first.** Admin → Customers lists the newest customer at the top, with a way back to the current order, which sorts by most recent order. Check the other admin lists for the same problem.
2. **Admin search must not drop letters** when someone types fast, in every admin search box.
3. **Phone on the customer's profile.** Name, email **and phone** shown together in Account → Profile. The phone can be edited there, it pre-fills checkout the way a saved address does, and a phone typed at checkout lands on the profile.
4. **Sign-up / sign-in card stuck loading.** This happens mostly on a weak signal and sometimes on a normal one, typically when the visitor arrives from the invitation email. The card must either appear or say clearly what went wrong and offer a retry. It must never spin forever.

## Skills read

- `AGENTS.md` (§2 workflow, §6, §8, §9 migration rules, §10 auth)
- `.agents/skills/clerk` (prebuilt components, provider, control components)
- `.agents/skills/supabase` (migration, RPC grants, PostgREST reload)
- `node_modules/@clerk/react` + `@clerk/shared` source, read directly. See finding D below.

## Existing code inspected

- `src/app/[locale]/admin/customers/page.tsx`, `src/services/admin/customers.ts`, `customers/export/route.ts`
- `supabase/sql/0024_customers.sql`: `customer_directory`, `customer_summary` (`order by "lastOrderAt" desc nulls last, "joinedAt" desc`), `sync_clerk_user`
- Ordering of every `src/services/admin/*.ts` list
- `src/components/admin/AdminSearch.tsx` (the only URL-driven admin search; used by 11+ pages)
- `src/app/[locale]/account/profile/page.tsx`, `src/components/account/ClerkAccountRows.tsx`, `src/services/account.ts` (`ensureUserRowId`), `src/lib/auth.ts` (`getViewer`)
- `src/app/[locale]/checkout/page.tsx`, `src/components/checkout/CheckoutView.tsx` (`customerPhone` starts as `""`), `src/actions/checkout.ts` (`saveAddress` path), `src/schemas/checkout.ts` (`customerPhone` 7–40 chars)
- `src/app/api/webhooks/clerk/route.ts` (sends Clerk's phone, usually `null`)
- `src/components/auth/{SignUpForm,SignInForm,KhemClerkProvider,AuthShell}.tsx`, sign-in/sign-up layouts and pages, `src/providers/session-provider.tsx`, `src/actions/admin/invitations.ts` (invitation `redirectUrl` → `/sign-up`), `next.config.ts` CSP (Turnstile and the Clerk host are already allowed)

## Findings

**A. Customers order.** `customer_summary()` sorts by *last order*, so a person who just signed up or was just invited (0 orders) drops to the **bottom** of the list. The CSV export uses the same RPC.
Other lists checked: orders (`placedAt desc`), newsletter (`createdAt desc`), invitations (`-created_at`), credits (`earnedAt desc`), discounts, promotions, offers, journal, sales and expenses are already newest first. Products, collections and categories use the manual `sortOrder`, and rewards sorts by points balance (a leaderboard). Both are deliberate, so they stay. **Customers is the only list to fix.**

**B. Search drops letters.** `AdminSearch` remembers only the *last* term it wrote to the URL (`pushedTerm`). When two debounced writes are in flight ("ab", then "abc") and the older navigation finishes last, `urlTerm = "ab"` no longer matches `pushedTerm = "abc"`. The component treats that as an outside change and resets the box to "ab", which deletes the "c". It is worst on slow connections, where navigations overlap.

**C. Phone.** `"User".phone` exists but is only ever filled from Clerk, and phone is not a Clerk sign-up field here, so it is almost always empty. Worse, `sync_clerk_user()` sets `phone = payload.phone` on **every** `user.updated`, so any phone the site stored would be wiped to `null` the next time Clerk fires. Checkout always starts with an empty phone field. The admin already shows `customer.phone` (list and detail), so the admin side needs nothing more.

**D. Auth card stuck.** `<SignUp>` and `<SignIn>` render nothing until Clerk downloads **two** scripts from the Clerk host (`clerk-js` and `@clerk/ui`). Clerk gives each one **15 s** (`scriptLoadTimeout` default 15000 in `@clerk/shared/loadClerkJsScript`). On a weak mobile signal, or a slow first TLS handshake to the Clerk subdomain from an email app's in-app browser, that limit is exceeded. Clerk then sets its status to `"error"` and **never retries**, even if the script finishes a second later. Our pages have no `<ClerkLoading>` or `<ClerkFailed>` handling, so the visitor sees an empty or spinning card forever. The invitation path is hit hardest: it is a cold start (new browser, no cache, no warm connection to the Clerk host), and the visitor also arrives through a redirect from the Clerk host. The same applies to `/sign-in` and to the profile sheet's `<UserProfile>`.

## Decisions / assumptions

1. Customers: add a `sort_by` parameter to `customer_summary` with values `'newest'` (default: `"joinedAt" desc`, then `id`) and `'recent'` (the current order). The page gets two chips, **Newest** and **Recent order**, carried in `?sort=` next to `?account=`. The export follows the same `sort`.
2. "Dashboard … name and email" is read as the **customer's account profile** (Account → Profile), because the admin already shows phone. If the owner meant something else, they can say so at approval.
3. Phone is **owned by KHEM** (`"User".phone`), not Clerk. Turning on Clerk phone numbers would mean SMS verification, cost and Egypt delivery problems, all for a contact number. The webhook **keeps** a stored phone when Clerk sends none.
4. Checkout pre-fills the phone from the profile. On a successful signed-in order, the phone is saved to the profile **only if the profile has none**. An existing number is never overwritten silently; the customer changes it in Profile. Guests are unaffected.
5. Auth loading: fix it in our code, without forking Clerk.
   - A KHEM-styled **skeleton** inside `<ClerkLoading>`, so the card area never sits blank.
   - A **"Taking longer than usual" panel** inside `<ClerkFailed>` with a **Try again** button (a full reload: the browser cache now holds part of the script, so the second attempt is faster). It appears once Clerk itself gives up.
   - Raise Clerk's script timeout from 15 s to **45 s** by passing `scriptLoadTimeout` through the provider options. `ClerkProvider` spreads its props into the loader call (`...this.options`), but the prop is **not in Clerk's public types**, so it goes through one small typed wrapper with a comment saying exactly that. If the owner prefers not to rely on an undocumented option, drop this item; the fallback alone still ends the infinite spinner.
   - Add `<link rel="preconnect">` to the Clerk host (derived from the publishable key, like the CSP) on the auth and account layouts, so the TLS handshake starts with the HTML.
   - Apply this to `/sign-up`, `/sign-in`, and the `<UserProfile>` sheet.

## Files likely to change

- `supabase/sql/0103_customers_newest_and_phone.sql` (new): `customer_summary(search_term, limit_count, offset_count, sort_by)` (drop the old 3-arg version, re-create it, re-revoke and re-grant to `service_role` only); `sync_clerk_user` with `phone = coalesce(nullif(payload->>'phone',''), phone)` on update; a new `set_user_phone(clerk_id text, new_phone text)` (security definer, `service_role` only), or a direct service-role update (decided while writing; an RPC is preferred to match the house style).
- `src/services/admin/customers.ts`: `sort` in `CustomerListFilter`; `listAllAdminCustomers` passes it through.
- `src/app/[locale]/admin/customers/page.tsx`: sort chips; `?sort=` read and kept in pagination.
- `src/app/[locale]/admin/customers/export/route.ts`: honour `?sort=`.
- `src/components/admin/AdminSearch.tsx`: echo detection fixed (see requirements).
- `src/services/account.ts`: `getProfilePhone(clerkUserId)`; `ensureUserRowId` already exists.
- `src/actions/profile.ts` (new): `updateProfilePhone(formData)`, which checks the session, validates with Zod, ensures the `"User"` row, writes, and revalidates `/account/profile`.
- `src/schemas/profile.ts` (new): the phone schema, sharing the rule with `checkout.ts` (7–40 chars, digits, spaces, `+ - ( )`).
- `src/components/account/ProfilePhoneRow.tsx` (new): a row under "Personal details" in the Account group, showing the phone or "Add a phone number" and editing inline.
- `src/app/[locale]/account/profile/page.tsx`: load the phone and render the row.
- `src/app/[locale]/checkout/page.tsx`: pass `viewer.phone`. `CheckoutView.tsx`: initial `customerPhone`.
- `src/actions/checkout.ts`: after a successful signed-in order, save the phone if the profile has none (best-effort; it never fails the order).
- `src/components/auth/ClerkLoadState.tsx` (new): skeleton + failed panel. Edit `SignUpForm.tsx`, `SignInForm.tsx`, `ClerkAccountRows.tsx`, `KhemClerkProvider.tsx` (timeout), and the sign-in, sign-up and account layouts (preconnect).
- `src/lib/clerk-host.ts` (new, small): the Clerk host decoded from the publishable key. `next.config.ts` keeps its own copy, since it runs at build time.
- `src/lib/i18n/dictionaries/{en,ar}.ts`: new strings (phone row, loading/failed panel), with Arabic in simple فصحى.

## Implementation requirements

### 1. Customers newest first
- The SQL `order by` for `'newest'` is `"joinedAt" desc nulls last, id`. For `'recent'` it is today's clause plus `, id`, a stable tiebreak so paging never repeats or skips a row. Unknown values fall back to `'newest'`.
- Chips: **Newest** (default; no param) and **Recent order** (`sort=recent`). Both keep `q`, `account` and page reset. Same `FilterChips` component and look.
- The account-filtered path (`listAllAdminCustomers`) passes the sort as well.

### 2. AdminSearch
- Replace the single `pushedTerm` with the **list of terms written and not yet echoed** (state array). When `urlTerm` changes:
  - If it is in that list, it is our own echo: drop it and every older entry, and leave the input alone.
  - Otherwise it is a real outside change (Back button, link): set `term = urlTerm` and clear the list.
- While the input **has focus** and a write is pending, never overwrite the user's text from the URL.
- Keep the 250 ms debounce, `replace`, `scroll:false`, the transition and the `data-pending` dimming. Update the ⚠ comment to describe the new rule.
- Since all admin list pages use this one component, the fix covers all of them. Also check the client-side filter inputs (`IngredientProductsPanel`, `CampaignAudienceList`, `InvitationList`, `CampaignSendLog`). They are plain controlled inputs without URL round-trips, so they are expected to be fine; confirm by reading them, and change nothing if so.

### 3. Profile phone
- The row appears in the "Account" group, above "Personal details": a phone icon, the label "Phone", and the number (`dir="ltr"`) or "Add a phone number". Tapping it opens an inline field with **Save** and **Cancel** buttons, with the same height, borders, gold focus ring and 13/11 px type as the neighbouring rows. Errors are shown inline. While saving, the button is disabled with no layout shift.
- An empty value clears the phone (allowed).
- Server action: session first (`getViewer()`); the Zod schema; `ensureUserRowId(viewer)`; the write; `revalidatePath` for the localized profile and checkout. It returns `{ ok: true, phone } | { ok: false, error }`. The phone is never logged.
- Checkout: `customerPhone` starts as the profile phone. The guest flow does not change.
- Saving from checkout: only when the order was placed by a signed-in customer **and** the stored phone is empty. It never throws into the order result.

### 4. Auth loading
- The skeleton is the card's size (400 px measure, about 420 px tall on phones), on the ivory ground, with soft pulsing bars (opacity only, `ease-luxury`, no transform or bounce) and an `aria-busy` label. It must not shift layout when the real card replaces it.
- The failed panel uses the same frame. Heading: "The door is taking a moment". Body: "Your connection is slow, so the sign-in form did not finish loading." Then a **Try again** button, which calls `window.location.reload()`. Arabic equivalents in simple فصحى.
- Timeout wrapper: `const clerkLoadOptions = { scriptLoadTimeout: 45_000 }`, spread into `<ClerkProvider>` with a short comment that cites the Clerk source line and notes the option is not part of the public types. No `any`: use a typed object cast to `Partial<ComponentProps<typeof ClerkProvider>>`.
- Preconnect: `<link rel="preconnect" href="https://<clerk-host>" crossOrigin="anonymous" />`, rendered from the three layouts only (never site-wide, so signed-out public pages stay Clerk-free).
- Do not set `prefetchUI={false}` anywhere (AGENTS.md §10.2).

## Security requirements

- `customer_summary` and `set_user_phone` are revoked from `public, anon, authenticated` and granted to `service_role` only. `sort_by` is compared against literals and never interpolated.
- The phone write is keyed **only** by the session's Clerk id, never by a form field. It is Zod-validated and length-capped by the existing `char_length(phone) <= 40` check.
- The webhook change only *keeps* data; it cannot grant anything. `role` is untouched.
- No PII in logs. Admin pages and actions keep `requireAdmin()`.

## Acceptance criteria

- Admin → Customers shows the most recently joined person first, and a brand-new sign-up with no orders appears at the top. **Recent order** restores today's order. Paging is stable in both, and the CSV follows the chosen sort.
- Typing "abcdefgh" fast into any admin search box (also with DevTools throttled to Slow 3G) leaves exactly "abcdefgh" in the box and filters by it. The Back button still restores the earlier term.
- Profile shows the phone. Add, edit and clear all work and survive a reload. Checkout pre-fills it. A first order with a typed phone saves it to an empty profile. A Clerk profile edit (`user.updated`) does not erase it. Admin → Customers shows it.
- On `/sign-up` (including via an invitation link), `/sign-in` and the profile sheet: a skeleton shows while Clerk loads. With the Clerk host blocked in DevTools, the "taking a moment" panel appears instead of a spinner, and **Try again** recovers once it is unblocked. On Slow 3G the card loads within 45 s instead of failing at 15 s.
- `tsc`, ESLint and the build are clean.

## Checks to run

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
- `npm test` (if any tests cover the touched modules)
- Apply 0103 locally with `npm run db:migrate` (it prints "PostgREST schema cache reload signalled"). **Not applied to production** until the owner says so.

## Manual test steps (after implementation)

1. `npm run db:migrate`, then `npm run dev`.
2. **Customers:** sign in as the local test admin and open `/admin/customers`. The top row is the newest `Joined` date. Click **Recent order** to sort by last order. Download the CSV in each mode.
3. **Search:** in `/admin/customers` and `/admin/products`, set DevTools Network to Slow 3G and type a long word quickly. No letters are lost. Clear the box, press Back, and the earlier term returns.
4. **Phone:** as a customer, open `/account/profile`, add `+20 100 000 0000`, reload, and check it is still there. Go to `/checkout` and confirm the phone is pre-filled. Clear the profile phone, place a cash order with a phone typed in, return to Profile and confirm it was saved. In Admin → Customers, confirm the phone shows. Edit the name in the Clerk profile sheet and confirm the phone is still there after the webhook (or by calling `sync_clerk_user` with `phone: null`).
5. **Auth:** in a private window with Slow 3G, open `/sign-up`; the skeleton shows, then the card. In DevTools → Network → Block request domain, block the Clerk host and reload; the "taking a moment" panel shows. Unblock and click **Try again**; the card loads. Repeat for `/sign-in` and `/ar/sign-up`. Send yourself an invitation from Admin → Customers → Invitations and open the link on a phone over mobile data.

## Outcome (2026-12-13)

Approved by the owner, with the 45 s timeout ("do the best UX"). Built on `feat/admin-phone-auth-loading` (stacked on the gift-wrap commits), as four local commits. **Not pushed.**

- **Migration number is 0103, not 0102.** `0102_gift_wrap_only.sql` landed on the branch first. It is **not applied**: `.env.local` points at production, so it waits for the owner. Code runs either way, because the customers list falls back to the 3-argument RPC on `PGRST202`. Until 0103 is applied, the list keeps the old order and a Clerk `user.updated` can still erase a saved phone.
- **Customers:** Newest is the default, with a quiet "Sort: Newest · Recent order" switch beside the count, and the CSV follows it. No other admin list needed changing (finding A).
- **Search:** I could not reproduce lost letters locally, even with throttled CDP (1.2 s latency), randomised and real keystrokes, and the old component. In dev, Next drops superseded navigations, so echoes came back in order. The fix still closes the race for out-of-order echoes: the box remembers every term it wrote since the last outside change and ignores late echoes of them. Verified that typing, link and Back all sync. If the owner still sees it in production, I need the device/browser and page to dig further.
- **Phone:** the row sits under "Name & email" (now subtitled with the name and email) and edits inline. Validation in `src/schemas/profile.ts` runs on both client and server. Checkout pre-fills from the profile, and an order saves the phone to the profile only when the profile has none. Save was **not exercised** (it would write to the production DB); on-page validation, Escape and focus return were checked.
- **Auth:** checked in a browser with Clerk's scripts blocked. The skeleton shows immediately, "still on its way" at 6 s, Try again at 20 s, and the failed panel at about 45 s (the skeleton was still up at 23 s, which proves the raised timeout is honoured). Try again recovers once the scripts are unblocked. EN and AR checked, plus desktop width (400 px). The preconnect `<link>` is emitted on the auth routes.
- Checks: `tsc` and `eslint` clean, `next build` OK, unit tests 107/108. The one failure, `merchant-feed.test.ts`, is pre-existing: it fails identically on the base commit because the test imports a `server-only` module.
