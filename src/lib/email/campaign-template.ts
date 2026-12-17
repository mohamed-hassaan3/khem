/**
 * The campaign letter.
 *
 * Built from the same kit as every other KHEM email — `luxuryShell`,
 * `ctaButton`, `paragraph`, `signatureBlock` — so a marketing letter and an
 * order confirmation are recognisably from the same house.
 *
 * ## Two differences from every other letter here, both forced
 *
 * **No inline logo.** Resend's batch API refuses attachments (confirmed in
 * `node_modules/resend/dist/index.d.mts`), and a campaign is sent in batches. So
 * the signature's mark comes from `logoSrc(null)` — the absolute-URL fallback
 * that `logo.ts` already provides for exactly this case. A reader who blocks
 * remote images sees the wordmark and the `alt`, which is why the signature was
 * built with live text under the image in the first place.
 *
 * **A per-recipient unsubscribe link.** Every letter carries that subscriber's
 * own token, which is what makes withdrawal work and what makes the letter
 * lawful. It is the reason a campaign is composed once per recipient rather than
 * once per campaign.
 *
 * ## The editor's prose is escaped
 *
 * Everything from the dashboard — subject, body, labels, links — is written by
 * an administrator, and it is still escaped. `escape.ts` is not applied here
 * because the author is untrusted; it is applied because a stray `&` in "Oud &
 * Amber" would otherwise arrive as broken markup in ten thousand inboxes.
 *
 * The body is **plain paragraphs**, split on blank lines. The editor writes
 * text; this decides what it looks like.
 */

import { LOCALE_DIRECTION, type Locale } from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import type { SocialProfile } from "@/src/types/contact";

import { CAMPAIGN_FRAME_COPY } from "./campaign-copy";
import { escapeHtml, stripHeaderBreaks } from "./escape";
import { codeBlock, cta, inlineLink, para, signoff } from "./blocks";
import { SIGNATURE_COPY } from "./copy";
import { luxuryShell } from "./layout";
import type { EmailPayload } from "./templates";

export interface CampaignEmailInput {
  locale: Locale;
  subject: string;
  preheader: string;
  /** Plain text. Blank lines separate paragraphs. */
  body: string;
  heroUrl: string | null;
  heroAlt: string | null;
  ctaLabel: string;
  ctaHref: string;
  /** A real `discounts.code`, or null. */
  discountCode: string | null;
  /** This recipient's own unsubscribe URL, carrying their row's token. */
  unsubscribeUrl: string;
  socials: readonly SocialProfile[];
}

export function campaignEmail({
  locale,
  subject,
  preheader,
  body,
  heroUrl,
  heroAlt,
  ctaLabel,
  ctaHref,
  discountCode,
  unsubscribeUrl,
  socials,
}: CampaignEmailInput): EmailPayload {
  const frame = CAMPAIGN_FRAME_COPY[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";

  // Blank lines separate paragraphs; a run of them counts once.
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const parts: string[] = [];

  for (const part of paragraphs) parts.push(para(part, align));

  if (discountCode) {
    parts.push(codeBlock(frame.voucherLabel, discountCode, null, frame.voucherHow));
  }

  if (ctaLabel && ctaHref) {
    parts.push(cta(ctaLabel, ctaHref, true));
  }

  parts.push(signoff(frame.signoff, SIGNATURE_COPY[locale].house2, align));

  /*
   * The editor's hero, when there is one, takes the banner slot under the
   * masthead — the same place a house letter carries its photograph. Its URL is
   * the editor's upload; `hero()` escapes it like everything else.
   */
  const html = luxuryShell({
    locale,
    preheaderText: preheader || subject,
    // The eyebrow names who is writing; the subject carries the message.
    eyebrow: frame.eyebrow,
    headline: subject,
    body: parts.join(""),
    socials,
    banner: heroUrl && heroAlt ? { src: heroUrl, alt: heroAlt } : null,
    // A campaign is not a person's first letter, and it has its own fine print.
    help: false,
    footerNotes: [
      escapeHtml(frame.marketingNote),
      `${escapeHtml(frame.unsubscribe)} ${inlineLink(frame.unsubscribeLink, unsubscribeUrl)}`,
    ],
    /*
     * `logoSrc` omitted on purpose: no attachment is possible in a batch send,
     * so the footer uses the absolute-URL fallback. See the header.
     */
  });

  const text = [
    subject,
    "",
    ...paragraphs,
    "",
    ...(discountCode ? [`${frame.voucherLabel}: ${discountCode}`, frame.voucherHow, ""] : []),
    ...(ctaLabel && ctaHref ? [`${ctaLabel}: ${ctaHref}`, ""] : []),
    frame.marketingNote,
    "",
    frame.unsubscribe,
    unsubscribeUrl,
    "",
    "—",
    "KHEM Perfumes · Essence of Heritage",
    "Cairo, Egypt",
    SITE_URL,
  ].join("\n");

  return { subject: stripHeaderBreaks(subject), html, text };
}
