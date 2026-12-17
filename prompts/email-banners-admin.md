# Email banners in the admin (Content → Emails)

## Goal

Let the house change the photograph at the top of each customer email from the
admin, without a deploy. Today no customer email carries a banner at all: the
only image in any letter is the KHEM seal in the signature
(`public/email/khem-logo.png`, attached inline by `src/lib/email/logo.ts`).

This task adds three things:

1. **A banner slot** in the customer email shell (`luxuryShell()` in
   `src/lib/email/layout.ts`), between the KHEM crown and the eyebrow.
2. **Admin → Content → Emails**: one row per letter, each with a banner image,
   English and Arabic alt text, and a Show / Hide switch.
3. **"Send me a test"** on each row: the letter, with sample data, sent to the
   signed-in admin's own verified address.

The full letter redesign shown in the mockup
(https://claude.ai/artifact/APxUUQm7KYMeFTaaLG2EUa) is **not** part of this
task. This task only adds the banner slot to today's shell, in the place the
redesign puts it, so the redesign can be built on top later without moving it.

## Skills read

- `AGENTS.md` §1–2, §3, §5, §6 (Cloudinary, Resend), §8 (revalidation lists),
  §9 (migration and PostgREST reload rule), §10.1 (`requireAdmin()` on every
  admin page and action), §12.
- `.agents/skills/supabase/SKILL.md`: RLS on every table in `public`, verify
  with a real query after the change.
- `node_modules/next/dist/docs/` for Server Actions and `force-dynamic` admin
  pages, the same as every existing admin content page.

## Existing code inspected

- `src/lib/email/layout.ts`: `luxuryShell({ locale, preheaderText, eyebrow,
  headline, body, socials, logoSrc })`. Table layout, inline styles, MSO-safe.
  The banner goes in as a new optional input.
- `src/lib/email/templates.ts`: Inner Circle welcome (`newsletterWelcomeEmail`)
  and enquiry acknowledgement.
- `src/lib/email/order-templates.ts`: `customerOrderEmail()` (confirmation,
  shipped, delivered, cancelled, refunded) and `customerFeedbackEmail()`.
- `src/lib/email/welcome-templates.ts`: account welcome and invitation.
- `src/lib/email/private-code-mail.ts`: the Desk's "Give a code" letter.
- `src/lib/email/send-*.ts` and `src/actions/{contact,newsletter,marketing}.ts`:
  every place a customer letter is built and sent. Each is synchronous HTML
  building behind an async boundary that already fetches socials. The banner
  is fetched at that same boundary and passed down.
- `src/actions/admin/media.ts`: `signMediaUpload()`, a signed direct-to-Cloudinary
  upload, pinned to `khem/` folders. Reused unchanged.
- `src/app/[locale]/admin/content/heritage/page.tsx`: the pattern for a content
  page: `requireAdmin()`, `AdminPageHeader`, `AdminCard`, `SaveAllFrame`, rows
  editor.
- `src/actions/admin/content.ts`, `src/services/admin/content.ts`: content
  action and service shapes, with Arabic twin columns.
- `src/lib/admin/auth.ts`: `getAdminActor()` returns the admin's verified email,
  which is where a test letter goes.
- `src/lib/email/rate-limit.ts`: reused to throttle test sends.

## Decisions and assumptions

1. **Which letters get a banner.** Only letters carrying good news or brand
   content. Letters carrying bad news or a question stay plain, as the mockup
   argues, and are **not offered** in the admin, so nobody puts a photograph on
   a refund:

   | Key | Letter | Banner | Default image (Cloudinary) |
   |---|---|---|---|
   | `order_confirmed` | Order confirmed | yes | `hero-onyx_night.webp` |
   | `order_shipped` | On its way | yes | `craftsmanship-packaging.jpg` |
   | `order_delivered` | Delivered | yes | `hero-ivory_temple.webp` |
   | `order_feedback` | A day later | yes | `ingredients-card-Frankincense.webp` |
   | `account_welcome` | Welcome to the House | yes | `Inside-the-Atelier.jpg` |
   | `invitation` | Private invitation | yes | `HERITAGE-QUOTE-BAND.webp` |
   | `private_code` | A private code | yes | `hero-crimson_sun.webp` |
   | `inner_circle_welcome` | Inner Circle welcome | yes | `temple-passage-sets-closing.webp` |
   | order cancelled, refunded, enquiry acknowledgement | | no | none |

   Campaigns keep their own content under Admin → Campaigns and are not part of
   this list.
2. **Storage.** A new table `"EmailBanner"`, one row per key above: `key`
   (primary key, checked against the list), `imageUrl`, `alt`, `alt_ar`,
   `enabled`, `updatedAt`, `updatedBy`. Migration `0118_email_banners.sql`
   seeds the eight rows with the defaults above, **enabled**, with written alt
   text in both languages. RLS on, no policies: read and written only through
   the service-role client on the server, like the other admin content tables.
3. **The URL that goes into the email.** Stored as the Cloudinary original. At
   send time it is rewritten to `c_fill,g_auto,w_1200,h_660,q_auto:good,f_jpg`.
   The image is shown at 600×330; 1200 wide covers retina screens. It uses JPEG
   and not `f_auto`, because some mail clients cannot show WebP or AVIF.
   Only URLs on `res.cloudinary.com/<our cloud>` are accepted. Anything else is
   refused by the Zod schema, so a pasted third-party URL cannot become a
   tracking pixel in a customer letter.
4. **Remote image, not attachment.** The seal stays an inline attachment. The
   banner is a remote image: attaching eight photographs is heavy, and a
   missing banner degrades cleanly (alt text on a dark cell) where a missing
   seal would not.
5. **Failure is silent and safe.** If the banner read fails or returns nothing,
   the letter is sent without a banner. A banner can never stop an order email
   from going out.
6. **Cache.** Banners are read per send (one indexed read). Nothing public
   quotes them, so nothing is added to `src/lib/admin/revalidate.ts`.
7. **Test send.** Sent with fixed sample data (order KHEM-2027-1024 for
   "Laila", the codes from the mockup). The subject is prefixed `[Test]`. It
   goes only to the acting admin's verified email, never to an address typed in
   a field. Throttled to 10 per admin per 10 minutes. It uses the real builder
   functions, so what arrives is exactly what a customer would get.

## Files likely to change

- `supabase/sql/0118_email_banners.sql`: new table, seed, RLS, `notify pgrst`.
- `src/schemas/db/email-banner.ts`: row and input Zod schemas, `EMAIL_BANNER_KEYS`.
- `src/services/email-banners.ts`: `getEmailBanner(key)` for senders (never
  throws, returns `null`); `listEmailBanners()` for the admin.
- `src/lib/email/layout.ts`: `banner?: { src: string; alt: string }` on
  `LuxuryShellInput`, rendered as a full-width 600×330 row; a
  `cloudinaryEmailImage()` helper.
- Each builder listed above takes an optional `banner` and passes it through.
  Each sender fetches it next to `getSocialProfiles()`.
- `src/actions/admin/email-banners.ts`: `updateEmailBanner(input)` and
  `sendTestLetter(key)`, both with `requireAdmin()` as the first statement.
- `src/app/[locale]/admin/content/emails/page.tsx`: the page.
- `src/components/admin/EmailBannerEditor.tsx` (client): the row editor, built
  from the existing upload, alt-text and switch components. No new primitives.
- `src/app/[locale]/admin/content/page.tsx` and the admin navigation: add
  "Emails".
- `src/docs/`: a short section in the email docs (or a new `emails.md`)
  explaining where banners live and how to change them.

## Implementation requirements

- **Shell:** when `banner` is present, add a row with
  `<img src width="600" height="330" alt style="display:block;width:100%;max-width:600px;height:auto;border:0">`
  inside a `<td>` with an explicit dark `bgcolor`, so blocked images show a
  dark band and the alt text, not a white hole. No `border-radius`, no
  background-image (Outlook). RTL needs no change: the image is full width.
- **Admin page.** One `AdminCard` per letter, in the order of the table above.
  Each card shows:
  - a 600:330 preview of the current image
  - "Replace image" (signed upload to `khem/email/`)
  - Alt text (English) and Alt text (Arabic)
  - a Show in email switch
  - a "Send me a test" button
  - the line "Last changed by … on …"

  Saves go through `SaveAllFrame`. The test button is disabled while there are
  unsaved changes, with the hint "Save first: the test uses what is saved."
- **Validation (Zod, server side).**
  - `key` must be one of the eight keys.
  - `imageUrl` must be an https URL on our Cloudinary host, under
    `/image/upload/`.
  - Alt text: 1–160 characters in each language. When the switch is on, both
    languages are required.
- **Arabic.** The Arabic alt text follows `arabic-content-rules`: simple
  فصحى, perfume names stay in Latin capitals.
- **Copy in the admin** is plain and active ("Replace image", "Send me a test",
  toast "Test sent to you@…"). The error for an image that is not ours: "Use an
  image uploaded here. Links to other sites can't go in a customer email."

## Security requirements

- `requireAdmin()` as the first statement of the page and of both actions.
  Failure is a 404, as everywhere in the admin.
- Test letters go only to `getAdminActor()`'s verified email. The action takes
  no recipient argument.
- Banner URLs are allow-listed to our Cloudinary host and escaped with
  `escapeHtml()` like every other value written into email HTML.
- The table is RLS-on with no anon or authenticated grants. Writes happen only
  through the action.
- No personal data in the banner table. `updatedBy` stores the admin's email,
  as other admin audit columns do.

## Acceptance criteria

- With migration 0118 applied, every letter in the table carries its default
  banner, in both languages, and the three plain letters carry none.
- Replacing an image and saving changes the next letter sent. No deploy and no
  restart are needed.
- Switching a banner off removes the row entirely: no empty band.
- With the `EmailBanner` table unreachable, every letter still sends, without
  a banner.
- A pasted `https://example.com/x.jpg` is refused with the message above.
- "Send me a test" delivers to the admin's inbox with `[Test]` in the subject,
  and is refused after 10 sends in 10 minutes.
- In Gmail (web and Android), Apple Mail (iOS and macOS) and Outlook (web), the
  banner is full width, sharp, and does not push the 600px layout wider.
  Outlook desktop shows it at 600px.
- `tsc`, ESLint and `next build` pass.

## Checks to run

```
npx tsc --noEmit
npm run lint
npm run build
npm run db:migrate    # prints "PostgREST schema cache reload signalled"
npm run db:verify
```

Then one real query: `select key, enabled from "EmailBanner" order by key;`
returns eight rows.

## Manual test steps (after implementation)

1. `npm run dev`. Sign in as the test admin from `.env.local`.
2. Open `/admin/content/emails`. Eight cards appear, each with its photo.
3. On **Order confirmed**, press **Send me a test**. Open your inbox. The
   letter arrives with the Onyx Night banner above the headline.
4. Replace the image with any photo. Save. Send a test again. The new photo
   is in the letter.
5. Switch **Show in email** off. Save. Send a test. There is no banner and no
   gap.
6. Switch it back on, clear the Arabic alt text, and save. The save is refused
   and the field is marked.
7. Paste `https://example.com/a.jpg` as the image URL (if the field allows
   pasting). The save is refused with the message above.
8. Place a real cash-on-delivery test order on the site (Desk test mode). The
   confirmation letter carries the saved banner.
9. Open the same letter on a phone. The banner fills the width, and the text
   below it is unchanged.

---

## Outcome (2026-12-17)

Built on `feat/email-banners-admin`, on top of `feat/email-redesign` (ff65004).
Migration **0118** (`0118_email_banners.sql`). **Not applied yet.**

**What changed against the plan**

- **The banner slot already existed.** The redesign added it to `luxuryShell`.
  This task swaps the fixed photographs for the saved ones.
- **How letters read the saved banners.** Letters are built synchronously, so
  each sender calls `await primeEmailBanners()` just before building. It reads
  `"EmailBanner"` once, caches it for 60 s, and hands the rows to
  `emailBanner()` in `src/lib/email/banners.ts`. If the read fails, the code
  defaults are used. A save in the admin clears the cache, so the next letter
  uses the new photograph. The site runs as one Next process.
- **Senders primed:**
  - order status
  - feedback
  - account welcome
  - invitation
  - private code (send and preview route)
  - Inner Circle welcome (newsletter and marketing actions)
- **Captions** ("The atelier, Cairo", "Wrapped and sealed in Cairo") stay in
  code. They show only while the default photograph is in use, because a
  replaced photograph would make them untrue.
- **Each card saves on its own**, rather than through `SaveAllFrame`. Each
  letter is a separate decision.
- **Two test buttons:** "Send me a test" (EN) and "Test in Arabic". Both are
  disabled while the card has unsaved changes.
- **Test letters link the seal from the site** instead of attaching it. That
  is the footer's own fallback, and the campaign test does the same.
- **Sample data** moved to `src/lib/email/samples.ts`, which the test send
  uses.
- **Validation:**
  - The URL must be on our Cloudinary host, `co1xzkhf`.
  - Both descriptions are required, even while hidden.
  - Each description is at most 160 characters.
  - The table re-checks the same rules.

**Files**

- `supabase/sql/0118_email_banners.sql`
- `src/services/email-banners.ts`
- `src/lib/email/banners.ts`: saved rows, `emailBannerSrc`, defaults
- `src/lib/email/samples.ts`
- `src/actions/admin/email-banners.ts`
- `src/components/admin/EmailBannerEditor.tsx`
- `src/app/[locale]/admin/content/emails/page.tsx`, plus the hub card on
  `/admin/content`
- The eight sender call sites

**Checked**

- `tsc`, ESLint on the changed files, `email:preview` (33 files) and
  `next build` pass. The build shows `/admin/content/emails` as dynamic.

**Owner steps**

1. Apply 0118:

   ```
   KHEM_MIGRATE_CONFIRM=aws-0-eu-central-1.pooler.supabase.com npm run db:migrate
   ```

2. Open `/admin/content/emails`, replace a photograph, save, and send a test.
