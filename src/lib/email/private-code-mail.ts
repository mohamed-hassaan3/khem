import { ARABIC_INTL_LOCALE, formatPrice } from "@/src/lib/format";
import { LOCALE_DIRECTION, type Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import type { SocialProfile } from "@/src/types/contact";

import { escapeHtml, stripHeaderBreaks } from "./escape";
import { ctaButton, luxuryShell, mutedParagraph, paragraph, signoff, spacer } from "./layout";
import type { EmailPayload } from "./templates";
import { privilegeBlock } from "./welcome-templates";

/**
 * "A private code for you" — the letter the Desk sends with Give a code.
 *
 * (prompts/admin-people-and-benefits.md, Stage 4.) Same shell, signature and
 * privilege block as the welcome letter, so a customer receives one voice from
 * the house. An optional personal note from the Desk sits above the code; it is
 * escaped like every other string here and printed in the direction of its own
 * text (`dir="auto"`), so an Arabic note in an English letter still reads
 * right-to-left.
 *
 * What the code is worth comes from the discount row, read by the action at
 * send time — never typed into the letter by hand.
 */

const GOLD = "#c8a96a";
const IVORY = "#f7f4ec";
const SERIF = "Georgia, 'Times New Roman', serif";

interface PrivateCodeCopy {
  subject: string;
  preheader: string;
  eyebrow: string;
  /** Supports `{name}`. */
  headline: string;
  headlineNoName: string;
  intro: string;
  noteFrom: string;
  label: string;
  /** Supports `{value}`. */
  worthPercent: string;
  worthAmount: string;
  /** Supports `{amount}`. */
  minimum: string;
  selected: string;
  /** Supports `{date}`. */
  until: string;
  noExpiry: string;
  how: string;
  cta: string;
  why: string;
  signoff: string;
}

const COPY: Record<Locale, PrivateCodeCopy> = {
  en: {
    subject: "A private code for you, from KHEM",
    preheader: "The house has set something aside for you.",
    eyebrow: "A Private Privilege",
    headline: "{name}, this is for you.",
    headlineNoName: "This is for you.",
    intro: "The house has set aside a private code in your name. It works only with this email address.",
    noteFrom: "A note from the house",
    label: "Your private code",
    worthPercent: "{value}% off your order",
    worthAmount: "{value} off your order",
    minimum: "on orders from {amount}",
    selected: "on selected fragrances",
    until: "Yours until {date}.",
    noExpiry: "Yours to use whenever you are ready.",
    how: "Enter it at checkout with this email address. If you have an account, you will also find it waiting there.",
    cta: "Explore KHEM House",
    why: "You received this letter because KHEM House chose to send you a private code.",
    signoff: "With warm regards,",
  },
  ar: {
    subject: "رمز خاص لك من كِيم",
    preheader: "خصّصت لك الدار شيئًا خاصًا.",
    eyebrow: "امتياز خاص",
    headline: "{name}، هذا لك.",
    headlineNoName: "هذا لك.",
    intro: "خصّصت لك الدار رمزًا خاصًا باسمك، ولا يعمل إلا مع عنوان بريدك هذا.",
    noteFrom: "كلمة من الدار",
    label: "رمزك الخاص",
    worthPercent: "خصم {value}% على طلبك",
    worthAmount: "خصم {value} على طلبك",
    minimum: "على الطلبات من {amount}",
    selected: "على عطور مختارة",
    until: "صالح لك حتى {date}.",
    noExpiry: "استخدمه متى شئت.",
    how: "أدخله عند إتمام الطلب باستخدام عنوان البريد هذا. وإن كان لديك حساب، فستجده في انتظارك هناك أيضًا.",
    cta: "تعرّف على دار كِيم",
    why: "وصلتك هذه الرسالة لأن دار كِيم اختارت أن تمنحك رمزًا خاصًا.",
    signoff: "مع أطيب التحيات،",
  },
};

export interface PrivateCodeTerms {
  kind: "PERCENTAGE" | "FIXED";
  /** Percent 1–100, or piastres. */
  value: number;
  minimumOrderInCents: number;
  /** False when the code covers only some products or collections. */
  appliesToAll: boolean;
}

export interface PrivateCodeEmailInput {
  locale: Locale;
  firstName: string | null;
  code: string;
  terms: PrivateCodeTerms;
  /** ISO date, the earlier of the grant's and the code's own end. */
  expiresAt: string | null;
  /** Optional, from the Desk; plain text. */
  note: string | null;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}

/** "20% off your order on orders from EGP 1,000" — what the code does, in one line. */
export function privateCodeWorth(terms: PrivateCodeTerms, locale: Locale): string {
  const copy = COPY[locale];
  const worth =
    terms.kind === "PERCENTAGE"
      ? interpolate(copy.worthPercent, { value: String(terms.value) })
      : interpolate(copy.worthAmount, { value: formatPrice(terms.value) });
  const parts = [worth];
  if (!terms.appliesToAll) parts.push(copy.selected);
  if (terms.minimumOrderInCents > 0) {
    parts.push(interpolate(copy.minimum, { amount: formatPrice(terms.minimumOrderInCents) }));
  }
  return parts.join(locale === "ar" ? "، " : ", ");
}

function noteBlock(label: string, note: string, align: "left" | "right"): string {
  // The rule sits on the reading side: left in English, right in Arabic.
  const side = align === "right" ? "right" : "left";
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-${side}:2px solid ${GOLD};">
      <tr>
        <td style="padding:4px 0;padding-${side}:18px;text-align:${align};">
          <p style="margin:0 0 8px 0;font-family:${SERIF};font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${GOLD};">${escapeHtml(label)}</p>
          <p dir="auto" style="margin:0;font-family:${SERIF};font-size:16px;font-style:italic;line-height:1.8;color:${IVORY};white-space:pre-line;">${escapeHtml(note)}</p>
        </td>
      </tr>
    </table>`;
}

export function privateCodeEmail(input: PrivateCodeEmailInput): EmailPayload {
  const { locale } = input;
  const copy = COPY[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";

  const name = input.firstName?.trim() ?? "";
  const headline = name ? interpolate(copy.headline, { name }) : copy.headlineNoName;
  const note = input.note?.trim() ? input.note.trim() : null;

  const expiry = input.expiresAt
    ? interpolate(copy.until, {
        date: new Intl.DateTimeFormat(locale === "ar" ? ARABIC_INTL_LOCALE : "en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(input.expiresAt)),
      })
    : copy.noExpiry;
  const terms = `${privateCodeWorth(input.terms, locale)}. ${expiry}`;

  const body = [
    paragraph(copy.intro, align),
    ...(note ? [spacer(6), noteBlock(copy.noteFrom, note, align), spacer(22)] : [spacer(10)]),
    privilegeBlock(copy.label, input.code, terms),
    spacer(18),
    mutedParagraph(copy.how, align),
    spacer(10),
    ctaButton(copy.cta, `${SITE_URL}/collections`),
    spacer(26),
    signoff(copy.signoff, align),
    spacer(10),
    mutedParagraph(copy.why, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    headline,
    body,
    socials: input.socials,
    logoSrc: input.logoSrc,
  });

  const text = [
    headline,
    "",
    copy.intro,
    ...(note ? ["", `${copy.noteFrom}:`, note] : []),
    "",
    `${copy.label}: ${input.code}`,
    terms,
    copy.how,
    "",
    `${copy.cta}: ${SITE_URL}/collections`,
    "",
    copy.why,
    "",
    "—",
    "KHEM Perfumes · Essence of Heritage",
    "Cairo, Egypt",
    SITE_URL,
  ].join("\n");

  return { subject: stripHeaderBreaks(copy.subject), html, text };
}
