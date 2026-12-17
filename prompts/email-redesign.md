# Email redesign — every customer letter, one house voice

## Goal

Rebuild every customer email in the design and wording approved in the mockup
"KHEM House Letters" (https://claude.ai/artifact/APxUUQm7KYMeFTaaLG2EUa). That
means the 15 letters that exist today, both reminders shipped on 2026-12-17,
and the house packing slip.

What changes for the reader:

1. **Order letters open with a progress line**: Confirmed · Prepared · With
   courier · Delivered.
2. **A date, not a window.** "Expected by Saturday, 19 December" is worked out
   from the order date and `DELIVERY_MAX_DAYS`.
3. **Bottles in the receipt.** Each item shows its photo, its collection,
   concentration and size, and its quantity.
4. **Tone fits the news.**
   - Photography for good-news and brand letters.
   - Cancelled, refunded, payment-not-completed and enquiry letters stay
     quiet: no photo, money facts first.
5. **Cinzel where it loads** (Apple Mail and iOS), with Georgia everywhere
   else. Both are designed for.
6. **One help line** above the footer: the address, who answers, and when.
   The junk-folder notice moves to the **first** letter a person receives only.
7. **A new footer**:
   - the seal and house name
   - socials
   - Delivery & Returns · Contact · Your Account
   - city
   - an unsubscribe line on marketing letters only
8. **The feedback letter's "Write your comment →"** opens the product page with
   the comment field already open, and a star can pre-select the rating.

Banner images stay fixed in code for now. Making them editable is the next
task (`prompts/email-banners-admin.md`, migration 0118); this task adds the
banner slot it will fill.

**Not in scope:**
- "Your privilege ends soon" (mockup, new letter): later, on request.
- Inner Circle invitations.
- Any change to **when** a letter is sent, **who** receives it, or the sender
  addresses.

## Skills read

- `AGENTS.md` §1–3 (brand, palette, Cinzel/Inter), §5, §6 (Resend; React Email
  was named but every letter is hand-built HTML, see below), §8, §12.
- `node_modules/next/dist/docs/` for the one storefront change (the comment
  form reads the URL on the client of a prerendered page).
- `.agents/skills/supabase`: one read widened (product photos and facts for
  the mail record). No schema change.

## Existing code inspected

- **`src/lib/email/layout.ts`**: `luxuryShell()`, `ctaButton`, `paragraph`,
  `mutedParagraph`, `markedList`, `quoteBlock`, `signatureBlock`, `signoff`,
  `spacer`. Table layout with inline styles, safe in Word/Outlook, RTL-aware,
  and the seal is an inline attachment (`logo.ts`).
- **`src/lib/email/order-templates.ts`**:
  - `customerOrderEmail` (5 kinds)
  - `customerFeedbackEmail`
  - `customerPaymentReminderEmail`
  - `newOrderNotificationEmail` (packing slip)
  - helpers `receiptTable`, `addressBlock`, `giftBlock`, `paymentBlock`,
    `orderHref`, `commentHref`
- **`order-copy.ts`**: `ORDER_COPY`, `ORDER_LABELS`, `FEEDBACK_COPY`,
  `PAYMENT_REMINDER_COPY` (EN + AR).
- **`welcome-templates.ts` + `welcome-copy.ts`**: account welcome, invitation,
  `privilegeBlock`.
- **`private-code-mail.ts`**: the Desk's private code.
- **`templates.ts` + `copy.ts`**:
  - enquiry acknowledgement and Inner Circle welcome
  - the internal enquiry and signup notices
  - `SIGNATURE_COPY` (junk notice)
- **`campaign-template.ts` + `campaign-copy.ts`**: the campaign frame, which
  already has an optional hero.
- **`bag-reminder-mail.ts`**: the bag reminder.
- **`src/services/orders.ts`**: `getOrderForMail()`. Items carry `productSlug`,
  `productName`, `quantity` and `priceInCents`, but no photo or product facts.
- **`src/lib/merchant/policy.ts`**: `DELIVERY_MAX_DAYS = 3`,
  `RETURN_WINDOW_DAYS = 7`.
- **`src/components/ecommerce/CommentForm.tsx`**: `isOpen` and `rating` state;
  the anchor `#comments` sits on `ProductComments`.
- **`src/lib/routes.ts`**: `ACCOUNT_PATHS`.
- **Public routes**: `/return-exchange`, `/contact`.

## Decisions and assumptions

1. **Stay hand-built.** No React Email. The existing builders already handle
   Outlook, RTL and escaping, and their reasoning is in the files. This task
   changes the shell and the blocks, not the method.
2. **One new block library**, in `layout.ts` or `email/blocks.ts`. Every letter
   is built from these and nothing else:
   - `topline`
   - `masthead`
   - `hero`
   - `progress`
   - `eyebrow` / `headline`
   - `paragraph`
   - `callout`
   - `itemRows`
   - `totals`
   - `twoCols`
   - `giftCard`
   - `promises`
   - `codeBlock`
   - `list`
   - `quote`
   - `yourMessage`
   - `cta`
   - `signoff`
   - `helpLine`
   - `footer`

   The visual spec is the mockup. Tokens are unchanged: `#0d0d0d`, `#141416`,
   gold `#c8a96a`, champagne `#e6d6a8`, ivory `#f3efe6`, muted `#8f8f92`,
   line `#2a2a2d`.
3. **Fonts.** `<link>` to Google Fonts Cinzel in `<head>`, so Apple Mail and
   iOS render it. `font-family: 'Cinzel', Georgia, 'Times New Roman', serif`
   for display text, and the system sans stack for body text. Arabic uses the
   system Arabic stack. No other web font.
4. **The progress line** is a 4-cell table:
   - a diamond glyph per step: filled gold = done; outlined with a gold centre
     = now; outlined grey = next
   - a 1 px rule row behind the diamonds
   - labels in uppercase 9 px (Arabic 11 px, no letter-spacing)

   Steps by letter:

   | Letter | Step shown |
   |---|---|
   | Confirmation | Confirmed |
   | Shipped | With courier |
   | Delivered | Delivered |
   | Cancelled, refunded, reminders | no progress line |

   "Prepared" has no status of its own today. It lights together with "With
   courier".
5. **Expected date.** `placedAt` + `DELIVERY_MAX_DAYS`, in Africa/Cairo,
   formatted per locale ("Saturday, 19 December" / «السبت، 19 ديسمبر»).
   Shown on the confirmation and on the shipped letter. If the date has
   already passed when a shipped letter goes out, the line reads "Arriving
   shortly" instead. A date is never shown in the past.
6. **Item facts and photos.** `getOrderForMail()` gains one extra query:
   `Product` by the order's slugs (collection name, concentration, `volumeMl`)
   and its primary `ProductImage`. These are joined in TypeScript, like
   `getOrderForFeedback()` does.
   - A missing product or photo still prints the line, using the snapshot name.
   - Thumbnails are 64×84, Cloudinary `c_fill,g_auto,w_128,h_168,q_auto:good,f_jpg`.
7. **Banners.** These are fixed code constants for now, using the mockup's
   images (one per letter, listed in `email-banners-admin.md`). Each banner is
   600×330, Cloudinary `w_1200,h_660,f_jpg`, with alt text in EN and AR.
   - No banner on: cancelled, refunded, payment not completed, enquiry
     acknowledgement, bag reminder.
   - The banners task later swaps the constants for the database row.
8. **The junk notice** stays only on the first letter a person receives:
   - order confirmation
   - account welcome
   - Inner Circle welcome
   - invitation
   - enquiry acknowledgement

   It is removed from every other letter.
9. **The promises row** reads "Wax-sealed by hand · A sample in every parcel ·
   7 days to return" / «مختومة بالشمع يدويًا · عيّنة هدية في كل طرد · إرجاع
   خلال 7 أيام». All three are true today. It appears on the confirmation only.
10. **The gift card preview** shows the card text on a paper-coloured panel
    with a wax-seal dot, so the buyer can catch a typo. Wrap-only gifts print
    as before. It appears on the confirmation only.
11. **The shipped letter's "Your first wear"** has three short tips:
    - two sprays on the pulse points
    - give it ten minutes
    - don't rub

    **The delivered letter's "Worth knowing"** has three short notes:
    - keep it from heat and light
    - the sample in your parcel
    - 7 days to return

    The wording is from the mockup, EN + AR.
12. **Copy.**
    - All new and changed prose lives in the existing `Record<Locale, …>` copy
      files. The mockup's English is the source.
    - Arabic follows `arabic-content-rules`:
      - simple فصحى
      - perfume names in Latin capitals
      - Signature = سيجنتشر, Gemstone = الأحجار الكريمة
      - Noir = نور
      - fragrance news = «العطور الجديدة»
    - Subjects:
      - Confirmation: "Your order is confirmed · {orderNumber}"
      - Shipped: "On its way · {orderNumber}"
      - Delivered: "It has arrived, {name}"
      - Feedback: "How does {product} wear on you?" (the first item's name;
        falls back to today's subject when there are several)
      - Cancelled and refunded keep the order number in the subject.
13. **Feedback letter.**
    - Each item shows its photo and a "Write your comment →" link to
      `…/perfume/<slug>?comment=open#comments`.
    - Five stars after the item, each linking with `&rating=N`.
    - The order's gift bottles are **not** listed: the buyer has not worn them.
      If every item was a gift, the letter is not sent; the claim still stands.
14. **Storefront change (the only one).**
    - `CommentForm` reads `window.location.search` once on mount.
    - `comment=open` → open the form, scroll `#comments` into view and focus
      the textarea.
    - `rating=1..5` → pre-select that rating.
    - It doesn't use `useSearchParams`, so the product page stays prerendered.
    - Invalid values are ignored.
15. **Packing slip** (house only, English, dense), as in the mockup:
    - **Subject:** `New order {n} · EGP {total} · Gift · {area}`
    - **Top:** an amber gift flag
    - **Items table:** item, qty, price, plus the house sample line
    - **Grid:**
      - customer
      - deliver by
      - address
      - card text to write by hand
    - **Bottom:** an "Open in admin" link

    SKUs are shown only if the column exists on the product; nothing is
    invented.
16. **Plain-text parts** are kept for every letter and follow the new wording.

## Files likely to change

- `src/lib/email/layout.ts` (shell, footer, fonts, banner slot) and a new
  `src/lib/email/blocks.ts`.
- `src/lib/email/banners.ts`: the code constants (key → url, alt EN/AR).
- `src/lib/email/dates.ts`: the expected date, Cairo time zone.
- `order-templates.ts`, `order-copy.ts`.
- `welcome-templates.ts`, `welcome-copy.ts`.
- `private-code-mail.ts`.
- `templates.ts`, `copy.ts`.
- `campaign-template.ts`.
- `bag-reminder-mail.ts`.
- `src/services/orders.ts`: item facts and photos in `getOrderForMail`.
- `src/components/ecommerce/CommentForm.tsx`: `comment=open`, `rating=N`.
- A preview script `scripts/email-preview.ts`. It renders every letter, EN + AR,
  from fixed sample data into a git-ignored folder, so every change can be
  checked in a browser without sending mail.

## Implementation requirements

- **Layout.** 600 px card. A single column below 480 px, using media queries in
  `<style>` for clients that honour them, and table widths that still read
  well where they are stripped (Gmail app).
- **RTL.**
  - Every block takes `align`.
  - Order numbers, prices, codes and emails are LTR islands.
  - The progress line mirrors.
- **Accessibility.**
  - Every image has alt text; decorative ones use `alt=""`.
  - Links are real `<a>` with descriptive text.
  - Contrast follows the mockup.
  - `role="presentation"` on layout tables.
- **Escaping.** Every interpolated customer value passes through `escapeHtml`:
  names, addresses, gift text, enquiry body, the Desk's note.
- **Images.** Only HTTPS Cloudinary URLs or our own `SITE_URL`. Explicit
  `width` and `height`, `display:block`, `border:0`.
- **Size.** Every letter stays under Gmail's 102 KB clipping limit. The preview
  script prints each letter's size and fails above 90 KB.
- **No change** to sending, claims, crons, addresses, headers or the copy of
  legal facts.

## Security requirements

- No new endpoints, no new data exposure. The mail record gains product facts
  and photos (public catalogue data) only.
- The comment-form change only reads the query string. It cannot post
  anything, and the existing rate limits and validation apply unchanged.
- Restore and unsubscribe links are untouched.

## Acceptance criteria

- The preview script renders all letters in EN and AR with no TypeScript errors.
  Each is under 90 KB and matches the mockup's structure:
  - 6 order letters
  - payment not completed
  - account welcome
  - invitation
  - private code
  - Inner Circle welcome
  - bag reminder
  - enquiry acknowledgement
  - campaign
  - packing slip
  - the two internal notices
- Real sends (Desk test mode) render correctly in:
  - Gmail web and Android
  - Apple Mail on iOS and macOS
  - Outlook web

  Cinzel shows in Apple Mail and Georgia in Gmail, with no broken layout in
  either.
- Confirmation shows the progress line, the expected date, bottle photos, the
  gift card preview, the promises row and the junk notice.
- The cancelled and refunded letters have no photo and no progress line, and
  show the money facts first.
- In the feedback letter, the link opens the product page with the comment
  field open and focused, and a star link pre-selects that rating.
- Arabic letters read right to left throughout, and no number or code is
  reordered.
- `tsc`, ESLint and `next build` pass. The product page stays static.

## Checks to run

```
npx tsc --noEmit
npm run lint
npx tsx scripts/email-preview.ts   # writes .email-preview/*.html + sizes
npm run build
```

## Manual test steps (after implementation)

1. Run `npx tsx scripts/email-preview.ts`. Open `.email-preview/index.html`
   and step through every letter in EN and AR. Narrow the window to phone
   width.
2. On the live site, after deploy, sign in as admin and switch Desk test mode
   on.
3. **Cash order.** Place one with a gift card and check the confirmation:
   - progress line
   - date
   - photos
   - gift card preview
   - promises row
4. In the admin, move the order to **Shipped** with a tracking code, then
   **Delivered**. Check both letters.
5. **Feedback letter.** The next morning, or by hand:

   ```
   /srv/khem/current/deploy/cron/khem-cron.sh order-feedback
   ```

   Then:
   - "Write your comment →" opens the product page with the comment form
     open.
   - The 4th star opens it with 4 stars chosen.
6. **Cancelled and refunded.** Cancel a second test order, and refund a card
   test order. Check both letters are quiet.
7. **Account letters.** Sign up a new account, use "Give a code", subscribe to
   the Inner Circle and send a contact form. Check each letter.
8. **Campaign.** Send a test campaign to yourself from Admin → Campaigns.
9. **Mail clients.** Open at least one letter in Gmail (web and phone), Apple
   Mail and Outlook web.

---

## Outcome (2026-12-17)

Built on `feat/email-redesign`, from main @ 163ac24.

**What was built**

- `src/lib/email/blocks.ts` is the shared block library. It has the masthead,
  hero, progress, callout, item rows, totals, two columns, gift card, promises,
  list, quote, framed note, code block, CTA, picks and sign-off.
- `layout.ts` `luxuryShell()` is the new shell. It adds:
  - the topline and banner slot
  - the Cinzel link
  - phone media queries
  - the help line and the new footer
  - `junkNotice` (off by default) and `footerNotes`

  The old helpers are kept and still exported.
- `banners.ts`: the fixed banners plus `emailThumbnail()`.
- `dates.ts`: `expectedDelivery()` (Cairo clock, never a past date),
  `replyBy()` (24 h, Sunday to Thursday).
- `services/orders.ts`: `getOrderForMail()` now also returns `facts` per slug
  (photo, collection EN/AR, concentration, type, size, SKU), using two extra
  reads. These are never fatal.
- Every customer email has been rebuilt:
  - the five order statuses
  - feedback
  - payment not completed
  - account welcome
  - invitation
  - private code
  - Inner Circle welcome
  - enquiry acknowledgement
  - bag reminder
  - campaign frame

  The packing slip is redesigned too. The two internal notices are unchanged.
- **Feedback email:**
  - **Gift bottles:** they are left out. If every bottle was a gift, the sender
    sends nothing (`feedbackItems()`).
  - **Links:** each link opens `?comment=open#comments`, and each star adds
    `&rating=N`.
- **`CommentForm`:**
  - It reads `window.location.search` once on mount.
  - `comment=open` opens the form, scrolls to it and focuses the field.
  - `rating=N` pre-selects the stars.
  - Product pages stay prerendered (checked in the build output).
- `npm run email:preview` renders 33 files to `.email-preview/` (git-ignored)
  with an index page. It fails above 90 KB. The largest letter is 22.6 KB.

**Decisions made while building**

- **No "Prepared" status.** The progress line goes Confirmed (now) on the
  confirmation, With courier (now) on shipped, and Delivered (now) on
  delivered.
- **The courier "will call" line was left out.** It is not confirmed true.
- **The Inner Circle welcome makes no frequency promise** ("twice a month"). It
  is not confirmed by the owner.
- **The Inner Circle benefits drop "boutique evenings".** The boutique opens
  in 2027.
- **The cancelled letter's money panel appears for card orders only.** A cash
  order owes nothing and was never charged.
- **The campaign hero moved into the banner slot.** Campaigns carry no help
  line and keep their marketing and unsubscribe lines in the footer.

**Checked**

- `tsc` and ESLint (email folder, orders service, CommentForm, preview script)
  pass.
- `next build` exits 0. Some runs print `getBestSellerSlugs` "fetch failed"
  lines; the count varies by run and the code is untouched.
- Preview screenshots:
  - confirmation EN, AR, and 375 px phone (columns and promises stack)
  - feedback, welcome, packing slip
  - all matching the mockup

**Not yet checked:** real inboxes (Gmail, Apple Mail, Outlook). That needs a
deploy and test-mode orders (manual steps above).
