/**
 * The two account letters: the welcome and the invitation.
 *
 * Both are built from the kit in `./layout.ts` — the same `luxuryShell`,
 * `ctaButton`, `paragraph` and `signatureBlock` the order mail and the Inner
 * Circle welcome use. Nothing about the house's email look is re-invented here;
 * this file contributes one new block (the voucher frame) and two compositions.
 *
 * The same mail-client constraints `./templates.ts` opens with apply: table
 * layout, inline styles only, no custom fonts, and a `text` alternative beside
 * every HTML part.
 *
 * ## The one untrusted value
 *
 * A customer's first name, from Clerk. It is escaped where it is written and
 * nowhere else has to think about it. Everything else in these letters is
 * author-written prose from `./welcome-copy.ts` or a value the database
 * produced — and the voucher code in particular is one `claim_welcome()` wrote
 * in the same transaction that claimed the letter, which is the whole reason
 * §7.2's "the code shown in the email is actually valid" holds.
 */

import { ARABIC_INTL_LOCALE } from "@/src/lib/format";
import { LOCALE_DIRECTION, localizePath, type Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import type { SocialProfile } from "@/src/types/contact";

import { emailBanner } from "./banners";
import { codeBlock, cta, label, para, picks, quote, signoff } from "./blocks";
import { escapeHtml, stripHeaderBreaks } from "./escape";
import { luxuryShell } from "./layout";
import type { EmailPayload } from "./templates";
import { ACCOUNT_LETTER_EXTRAS, ACCOUNT_WELCOME_COPY, INVITATION_COPY } from "./welcome-copy";

/**
 * A code, framed — the one voucher design every letter shares
 * (`blocks.codeBlock`). Kept under this name because the Inner Circle welcome,
 * the private-code letter and the campaign frame all call it.
 */
export function privilegeBlock(label: string, code: string, terms: string): string {
  return codeBlock(label, code, null, terms);
}

/** What a welcome letter needs to know. Assembled by the webhook. */
export interface WelcomeEmailInput {
  locale: Locale;
  /** From Clerk. Null for an account that carries no name. */
  firstName: string | null;
  /** The code `claim_welcome()` wrote, or null when no offer is running. */
  code: string | null;
  /** ISO-8601, already the earlier of the grant's and the campaign's end. */
  expiresAt: string | null;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}

/**
 * Sent once, when an account becomes real (prompts/email-redesign.md).
 *
 * The atelier photograph, the house in three true sentences, what the account
 * is for, the welcome code when one is running, and "Where to begin".
 * Transactional: it is about the account the person just created.
 */
export function accountWelcomeEmail({
  locale,
  firstName,
  code,
  expiresAt,
  socials,
  logoSrc,
}: WelcomeEmailInput): EmailPayload {
  const copy = ACCOUNT_WELCOME_COPY[locale];
  const extra = ACCOUNT_LETTER_EXTRAS[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";

  const name = firstName?.trim() ?? "";
  const headline = name ? interpolate(copy.headline, { name }) : copy.headlineNoName;

  const expiryLine = expiresAt
    ? interpolate(copy.privilegeExpiry, {
        date: new Intl.DateTimeFormat(locale === "ar" ? ARABIC_INTL_LOCALE : "en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(expiresAt)),
      })
    : copy.privilegeNoExpiry;

  // No code, no frame: an empty voucher promising nothing reads worse than a
  // letter that simply welcomes somebody.
  const privilege = code
    ? [
        para(copy.privilegeLead, align),
        codeBlock(copy.privilegeLabel, code, null, `${expiryLine} ${copy.privilegeHow}`),
      ].join("")
    : para(copy.noPrivilege, align);

  const collections = `${SITE_URL}${localizePath(locale, "/collections")}`;

  const body = [
    para(copy.house, align),
    para(copy.intro, align),
    privilege,
    label(extra.picksLabel, align),
    picks(
      extra.picks.map((pick) => ({
        name: pick.name,
        text: pick.text,
        href: `${SITE_URL}${localizePath(locale, `/perfume/${pick.slug}`)}`,
        imageUrl: pick.image,
        link: extra.discover,
      })),
      align,
    ),
    cta(copy.cta, collections, true),
    signoff(copy.signoff, extra.houseName, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    headline,
    body,
    socials,
    logoSrc,
    banner: emailBanner("account_welcome", locale),
    junkNotice: true,
  });

  const text = [
    headline,
    "",
    copy.house,
    "",
    copy.intro,
    "",
    ...(code
      ? [copy.privilegeLead, "", `${copy.privilegeLabel}: ${code}`, expiryLine, copy.privilegeHow]
      : [copy.noPrivilege]),
    "",
    `${extra.picksLabel}:`,
    ...extra.picks.map((pick) => `  ${pick.name} — ${SITE_URL}${localizePath(locale, `/perfume/${pick.slug}`)}`),
    "",
    `${copy.cta}: ${collections}`,
    "",
    copy.signoff,
    extra.houseName,
    SITE_URL,
  ].join("\n");

  return { subject: stripHeaderBreaks(copy.subject), html, text };
}

export interface InvitationEmailInput {
  locale: Locale;
  /**
   * Clerk's invitation URL, carrying the ticket. Comes straight from
   * `createInvitation()` — never assembled here.
   */
  url: string;
  expiresInDays: number;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}

/**
 * The house's own invitation letter. Short — an invitation should read like a
 * card, not a brochure — and it says in the footer why it reached somebody who
 * did not ask for it.
 */
export function invitationEmail({
  locale,
  url,
  expiresInDays,
  socials,
  logoSrc,
}: InvitationEmailInput): EmailPayload {
  const copy = INVITATION_COPY[locale];
  const extra = ACCOUNT_LETTER_EXTRAS[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";
  const expiry = interpolate(copy.expiry, { days: String(expiresInDays) });

  const body = [
    para(copy.intro, align),
    quote(extra.quote, extra.quoteBy),
    cta(copy.cta, url, true, escapeHtml(expiry)),
    signoff(copy.signoff, extra.houseName, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    headline: copy.headline,
    body,
    socials,
    logoSrc,
    banner: emailBanner("invitation", locale),
    junkNotice: true,
    footerNotes: [escapeHtml(extra.invitationWhy)],
  });

  const text = [
    copy.headline,
    "",
    copy.intro,
    "",
    copy.house,
    "",
    copy.linkLabel,
    url,
    "",
    expiry,
    "",
    copy.signoff,
    extra.houseName,
    SITE_URL,
  ].join("\n");

  return { subject: stripHeaderBreaks(copy.subject), html, text };
}
