/**
 * Notification emails sent to the house mailbox.
 *
 * Deliberately hand-built HTML rather than React Email (AGENTS.md §6): these
 * two templates are read only by the KHEM team, and pulling in a renderer for
 * an internal notification is weight without payoff. When a customer-facing
 * email lands — order confirmation, shipping update — React Email is the right
 * call for *those*, and nothing here is in its way.
 *
 * Mail-client constraints, which is why this looks like 2005 markup:
 *   - table layout, inline styles only (Gmail strips <style> blocks)
 *   - no custom fonts; Cinzel does not load in an inbox, so the serif stack
 *     degrades to Georgia and keeps the register
 *   - a `text` alternative always accompanies the HTML, for deliverability
 *
 * Every interpolated value passes through `escape.ts` first. No exceptions.
 */

import { LOCALE_DIRECTION, localizePath, type Locale } from "@/src/lib/i18n/config";
import type { SocialProfile } from "@/src/types/contact";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { interpolate } from "@/src/lib/i18n/interpolate";

import { CAMPAIGN_FRAME_COPY } from "./campaign-copy";
import { emailBanner } from "./banners";
import {
  callout,
  cta,
  framedNote,
  inlineLink,
  label,
  list,
  noDetect,
  para,
  paraHtml,
  signoff,
} from "./blocks";
import { ACKNOWLEDGEMENT_COPY, SIGNATURE_COPY, WELCOME_COPY } from "./copy";
import { replyBy } from "./dates";
import { escapeHtml, escapeMultiline, stripHeaderBreaks } from "./escape";
import { luxuryShell } from "./layout";
import { privilegeBlock } from "./welcome-templates";

export interface EmailPayload {
  subject: string;
  html: string;
  text: string;
}

const BACKGROUND = "#0d0d0d";
const SURFACE = "#141416";
const GOLD = "#c8a96a";
const IVORY = "#f3efe6";
const MUTED = "#8f8f92";
const BORDER = "#2a2a2d";

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/**
 * One label/value pair. `value` must already be escaped.
 *
 * Exported as `internalRow` alongside {@link internalShell} so
 * `./order-templates.ts` can build the house picking slip in the same dense
 * format, rather than inventing a second internal look. The local name stays
 * `row` because this file uses it a dozen times.
 */
function row(label: string, value: string): string {
  return `
    <tr>
      <td style="padding:0 0 20px 0;">
        <p style="margin:0 0 6px 0;font-family:${SANS};font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${MUTED};">${escapeHtml(label)}</p>
        <p style="margin:0;font-family:${SANS};font-size:15px;line-height:1.7;color:${IVORY};">${value}</p>
      </td>
    </tr>`;
}

/** Shared dark shell: gold rule, wordmark, content slot, footer note. */
function shell(heading: string, body: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:${BACKGROUND};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BACKGROUND};padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:${SURFACE};border:1px solid ${BORDER};">
            <tr>
              <td style="padding:40px 40px 0 40px;" align="center">
                <p style="margin:0;font-family:${SERIF};font-size:24px;letter-spacing:0.35em;color:${GOLD};">KHEM</p>
                <div style="height:1px;background-color:${GOLD};opacity:0.35;margin:24px 0 0 0;"></div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 40px 8px 40px;">
                <p style="margin:0;font-family:${SERIF};font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:${IVORY};">${escapeHtml(heading)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 40px 8px 40px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 40px 40px 40px;">
                <div style="height:1px;background-color:${BORDER};margin:0 0 20px 0;"></div>
                <p style="margin:0;font-family:${SANS};font-size:11px;line-height:1.8;color:${MUTED};">Sent automatically from khemperfumes.com. Reply directly to reach the sender.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * The internal notification format, for the one other module that needs it.
 *
 * `./order-templates.ts` sends the house a picking slip on every order, and it
 * must look like the enquiry notification directly above it in the same inbox —
 * dense, English, no seal. Re-exported rather than duplicated so a change to
 * the internal look lands in both.
 *
 * Deliberately **not** the customer-facing shell: that one is `luxuryShell` in
 * `./layout.ts`, and the difference between them is the difference between a
 * brand surface and a work queue.
 */
export const internalShell = shell;
export const internalRow = row;

export interface EnquiryInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

/** Contact-page enquiry. `replyTo` is set by the action, never by this file. */
export function enquiryEmail(input: EnquiryInput): EmailPayload {
  const heading = "New Enquiry";

  const html = shell(
    heading,
    [
      row("From", escapeHtml(input.name)),
      row("Email", escapeHtml(input.email)),
      row("Subject", escapeHtml(input.subject)),
      row("Message", escapeMultiline(input.message)),
    ].join(""),
  );

  const text = [
    "New enquiry — khemperfumes.com",
    "",
    `From:    ${input.name}`,
    `Email:   ${input.email}`,
    `Subject: ${input.subject}`,
    "",
    input.message,
  ].join("\n");

  return {
    // The visitor's own words never reach the header line — only the
    // enum-validated subject, and stripped of breaks regardless.
    subject: stripHeaderBreaks(`KHEM Enquiry — ${input.subject}`),
    html,
    text,
  };
}

/*
 * ── Customer-facing auto-replies ────────────────────────────
 *
 * These use `luxuryShell()` from `layout.ts`, not the internal `shell()` above.
 * Different audience, different job: the team wants the facts at a glance, the
 * visitor is meeting the house for the first time.
 */

/**
 * Acknowledgement sent to whoever filled in the contact form
 * (prompts/email-redesign.md).
 *
 * Quiet: no photograph and no shop button — the person came with a question.
 * It names the day a reply can be expected, and quotes their own message back,
 * escaped, which is the most reassuring thing such a letter can carry.
 */
export function enquiryAcknowledgementEmail(
  input: EnquiryInput,
  locale: Locale,
  socials: readonly SocialProfile[],
): EmailPayload {
  const copy = ACKNOWLEDGEMENT_COPY[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";
  const headline = interpolate(copy.headline, { name: input.name });
  const returns = `${SITE_URL}${localizePath(locale, "/return-exchange")}`;

  const body = [
    para(copy.intro, align),
    callout(
      copy.expectLabel,
      noDetect(escapeHtml(interpolate(copy.expectBy, { date: replyBy(locale) }))),
      noDetect(escapeHtml(copy.timing)),
      align,
    ),
    framedNote(
      copy.quoteLabel,
      `${escapeHtml(copy.subjectLabel)}: <span dir="ltr" lang="en">${escapeHtml(input.subject)}</span>`,
      escapeMultiline(input.message),
      align,
    ),
    paraHtml(`${escapeHtml(copy.whileYouWait)} ${inlineLink(copy.whileYouWaitLink, returns)}.`, align),
    signoff(copy.signoff, SIGNATURE_COPY[locale].house2, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    // Raw name: `luxuryShell` escapes the headline itself.
    headline,
    body,
    socials,
    junkNotice: true,
  });

  const text = [
    headline,
    "",
    copy.intro,
    copy.timing,
    "",
    `${copy.quoteLabel} — ${copy.subjectLabel}: ${input.subject}`,
    "",
    input.message,
    "",
    `${copy.whileYouWait} ${copy.whileYouWaitLink}: ${returns}`,
    "",
    copy.signoff,
    SIGNATURE_COPY[locale].house2,
    SITE_URL,
  ].join("\n");

  return { subject: stripHeaderBreaks(copy.subject), html, text };
}

const INNER_CIRCLE_LABEL: Record<Locale, string> = {
  en: "What it brings you",
  ar: "ما تمنحك إياه",
};

/**
 * Welcome sent to a new Inner Circle subscriber.
 *
 * @param unsubscribeUrl Carries the subscriber's own token. Rendered as an
 *   anchor in the footer, and appended to the plain-text part.
 * @param offer The welcome entitlement, when this subscription earned one —
 *   written by `claim_subscriber_offer()` in the same request, so the code
 *   printed here is one the checkout will honour.
 */
export function newsletterWelcomeEmail(
  locale: Locale,
  socials: readonly SocialProfile[],
  unsubscribeUrl: string,
  offer: { code: string; expiresAt: string | null } | null = null,
): EmailPayload {
  const copy = WELCOME_COPY[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";
  const frame = CAMPAIGN_FRAME_COPY[locale];
  const house = `${SITE_URL}${localizePath(locale, "/heritage")}`;

  const body = [
    para(copy.intro, align),
    label(INNER_CIRCLE_LABEL[locale], align),
    list(copy.benefits.map((text) => ({ text })), align),
    offer ? privilegeBlock(frame.voucherLabel, offer.code, frame.voucherHow) : "",
    cta(copy.cta, house, true),
    signoff(copy.signoff, SIGNATURE_COPY[locale].house2, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    headline: copy.headline,
    body,
    socials,
    banner: emailBanner("inner_circle_welcome", locale),
    junkNotice: true,
    footerNotes: [
      `${escapeHtml(copy.unsubscribe)} ${inlineLink(copy.unsubscribeLink, unsubscribeUrl)}`,
    ],
  });

  const text = [
    copy.headline,
    "",
    copy.intro,
    "",
    ...copy.benefits.map((benefit) => `- ${benefit}`),
    "",
    ...(offer ? [`${frame.voucherLabel}: ${offer.code}`, frame.voucherHow, ""] : []),
    `${copy.cta}: ${house}`,
    "",
    copy.unsubscribe,
    unsubscribeUrl,
    "",
    copy.signoff,
    SIGNATURE_COPY[locale].house2,
    SITE_URL,
  ].join("\n");

  return { subject: stripHeaderBreaks(copy.subject), html, text };
}

/** Inner Circle signup notification. */
export function newsletterEmail(email: string): EmailPayload {
  const heading = "Inner Circle Signup";

  const html = shell(
    heading,
    [
      row("Email", escapeHtml(email)),
      row(
        "Note",
        "Added from the home page form and recorded on the Inner Circle list. Nothing to do by hand — see Newsletter in the dashboard.",
      ),
    ].join(""),
  );

  const text = [
    "New Inner Circle signup — khemperfumes.com",
    "",
    `Email: ${email}`,
    "",
    "Recorded on the Inner Circle list. Nothing to do by hand.",
  ].join("\n");

  return { subject: "KHEM — New Inner Circle Signup", html, text };
}
