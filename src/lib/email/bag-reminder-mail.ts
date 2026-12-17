import "server-only";

import { LOCALE_DIRECTION, localizePath, type Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { restoreBagHref } from "@/src/lib/orders/restore-link";
import { getSocialProfiles } from "@/src/services/contact";
import type { BagReminderItem, BagReminderRecipient } from "@/src/services/saved-bags";
import type { SocialProfile } from "@/src/types/contact";

import { campaignFromAddress, inboxAddress } from "./addresses";
import { getEmailClient } from "./client";
import { escapeHtml, stripHeaderBreaks } from "./escape";
import {
  ctaButton,
  luxuryShell,
  mutedLink,
  mutedParagraph,
  paragraph,
  signoff,
  spacer,
} from "./layout";
import { logoAttachment, logoSrc } from "./logo";
import { unsubscribeHeaders, unsubscribeUrlFor } from "./send-campaign-mail";
import type { EmailPayload } from "./templates";

/**
 * "You left something behind" — one letter to a signed-in customer who left
 * their bag untouched for a day and has not said no to our letters (0117)
 * (prompts/payment-and-bag-reminders.md, part 2; supabase/sql/0115_saved_bags.sql).
 *
 * A marketing letter, and treated as one: sent from the campaign sender, with
 * its own unsubscribe link (the saved bag's token, 0117) and `List-Unsubscribe`
 * headers. No discount
 * and no false urgency — a luxury house waits. What it offers instead answers
 * the real reason somebody hesitates: will it suit me.
 *
 * Prices are left out on purpose. A sale may have started or ended since the
 * bag was filled, and the bag page shows the price that applies today.
 */

const GOLD = "#c8a96a";
const IVORY = "#f7f4ec";
const MUTED = "#8f8f92";
const BORDER = "#2a2a2d";
const BACKGROUND = "#0d0d0d";
const SERIF = "Georgia, 'Times New Roman', 'Cinzel', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

interface BagReminderCopy {
  /** Supports `{product}`. One item. */
  subjectOne: string;
  subjectMany: string;
  preheader: string;
  eyebrow: string;
  /** Supports `{name}`. */
  headline: string;
  headlineNoName: string;
  intro: string;
  label: string;
  reassure: string;
  cta: string;
  signoff: string;
  /** Why this reached them, and how to stop it. Not the Inner Circle line: most readers are not on the list. */
  why: string;
  unsubscribe: string;
}

const COPY: Record<Locale, BagReminderCopy> = {
  en: {
    subjectOne: "{product} is still in your bag",
    subjectMany: "Your selection is still in your bag",
    preheader: "Saved for you, whenever you are ready.",
    eyebrow: "Your Bag",
    headline: "Still thinking it over, {name}?",
    headlineNoName: "Still thinking it over?",
    intro:
      "Your bag is as you left it. Choosing a fragrance takes time, and you are welcome to take yours.",
    label: "In Your Bag",
    reassure:
      "Not sure yet? Every order carries a sample, and you have 7 days to return a bottle. Or write to us and we will help you choose.",
    cta: "Return To Your Bag",
    signoff: "With warm regards,",
    why: "You are receiving this because you have a KHEM account and left something in your bag. We send it once, and you can stop these letters at any time.",
    unsubscribe: "Unsubscribe",
  },
  ar: {
    subjectOne: "{product} ما زال في حقيبتك",
    subjectMany: "اختيارك ما زال في حقيبتك",
    preheader: "محفوظ لك، متى كنت مستعدًا.",
    eyebrow: "حقيبتك",
    headline: "ما زلت تفكّر، {name}؟",
    headlineNoName: "ما زلت تفكّر؟",
    intro: "حقيبتك كما تركتها. اختيار العطر يحتاج إلى وقت، فخذ وقتك.",
    label: "في حقيبتك",
    reassure:
      "لم تحسم أمرك بعد؟ في كل طلب عيّنة هدية، ويمكنك إرجاع الزجاجة خلال 7 أيام. أو اكتب إلينا لنساعدك في الاختيار.",
    cta: "العودة إلى حقيبتك",
    signoff: "مع أطيب التحيات،",
    why: "تصلك هذه الرسالة لأن لديك حسابًا لدى كِيم وتركت شيئًا في حقيبتك. نرسلها مرة واحدة، ويمكنك إيقاف هذه الرسائل في أي وقت.",
    unsubscribe: "إلغاء الاشتراك",
  },
};

/**
 * A small, sharp thumbnail. Cloudinary photos are cropped and re-encoded as
 * JPEG (some mail clients cannot show WebP or AVIF); anything else is used as
 * given, made absolute.
 */
function thumbnail(url: string): string {
  if (url.includes("res.cloudinary.com/") && url.includes("/image/upload/")) {
    return url.replace("/image/upload/", "/image/upload/c_fill,g_auto,w_128,h_168,q_auto:good,f_jpg/");
  }
  return url.startsWith("http") ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function itemRows(items: readonly BagReminderItem[], locale: Locale): string {
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";
  const ml = locale === "ar" ? "مل" : "ml";

  return items
    .map((item) => {
      const image = item.imageUrl
        ? `<td width="64" valign="top" style="padding:0 0 16px 0;"><img src="${escapeHtml(thumbnail(item.imageUrl))}" width="64" height="84" alt="" style="display:block;width:64px;height:84px;border:0;background-color:${BACKGROUND};" /></td><td width="16" style="font-size:0;">&nbsp;</td>`
        : "";
      const meta = [
        item.volumeMl ? `${item.volumeMl} ${ml}` : null,
        item.quantity > 1 ? `&times;&nbsp;${item.quantity}` : null,
      ]
        .filter(Boolean)
        .join(" · ");

      return `
        <tr>
          ${image}
          <td valign="middle" style="padding:0 0 16px 0;text-align:${align};">
            <p dir="ltr" style="margin:0;font-family:${SERIF};font-size:15px;letter-spacing:0.12em;text-transform:uppercase;color:${IVORY};">${escapeHtml(item.name)}</p>
            ${meta ? `<p style="margin:4px 0 0 0;font-family:${SANS};font-size:12px;color:${MUTED};">${meta}</p>` : ""}
          </td>
        </tr>`;
    })
    .join("");
}

function itemsBlock(items: readonly BagReminderItem[], locale: Locale, label: string): string {
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${BORDER};background-color:${BACKGROUND};margin:0 0 26px 0;">
      <tr>
        <td style="padding:24px 26px 8px 26px;">
          <p style="margin:0 0 18px 0;font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${GOLD};text-align:${align};">${escapeHtml(label)}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${itemRows(items, locale)}</table>
        </td>
      </tr>
    </table>`;
}

export interface BagReminderEmailInput {
  recipient: BagReminderRecipient;
  /** Signed `/cart?bag=…` link, or `null` without `ORDER_RESTORE_SECRET`. */
  bagHref: string | null;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}

export function bagReminderEmail({
  recipient,
  bagHref,
  socials,
  logoSrc: logo,
}: BagReminderEmailInput): EmailPayload {
  const locale = recipient.locale;
  const copy = COPY[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";

  const firstName = recipient.firstName?.trim().split(/\s+/)[0] ?? "";
  const headline = firstName ? interpolate(copy.headline, { name: firstName }) : copy.headlineNoName;
  const first = recipient.items[0];
  const subject =
    recipient.items.length === 1 && first
      ? interpolate(copy.subjectOne, { product: first.name })
      : copy.subjectMany;

  const href = bagHref ?? `${SITE_URL}${localizePath(locale, "/cart")}`;
  const unsubscribeUrl = unsubscribeUrlFor(recipient.unsubscribeToken);

  const body = [
    paragraph(copy.intro, align),
    spacer(6),
    itemsBlock(recipient.items, locale, copy.label),
    paragraph(copy.reassure, align),
    spacer(8),
    ctaButton(copy.cta, href),
    spacer(30),
    signoff(copy.signoff, align),
    spacer(10),
    mutedParagraph(copy.why, align),
    mutedLink(copy.unsubscribe, unsubscribeUrl, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    headline,
    body,
    socials,
    logoSrc: logo,
  });

  const text = [
    headline,
    "",
    copy.intro,
    "",
    `${copy.label}:`,
    ...recipient.items.map((item) => `  ${item.name}${item.quantity > 1 ? ` × ${item.quantity}` : ""}`),
    "",
    copy.reassure,
    "",
    `${copy.cta}: ${href}`,
    "",
    copy.signoff,
    "KHEM Perfumes — Essence of Heritage",
    "Cairo, Egypt",
    SITE_URL,
    "",
    copy.why,
    unsubscribeUrl,
  ].join("\n");

  return { subject: stripHeaderBreaks(subject), html, text };
}

/**
 * Send it. Called only by `src/app/api/cron/bag-reminders/route.ts` after
 * `mark_bag_reminded()` claimed the bag. Never throws.
 */
export async function sendBagReminder(recipient: BagReminderRecipient): Promise<void> {
  const resend = getEmailClient();
  if (!resend) {
    console.warn("[bag-reminder] RESEND_API_KEY is not set; reminder not sent.");
    return;
  }
  if (recipient.items.length === 0) return;

  try {
    const [socials, attachment] = await Promise.all([getSocialProfiles(), logoAttachment()]);

    const payload = bagReminderEmail({
      recipient,
      bagHref: restoreBagHref(recipient.bagId, recipient.locale),
      socials,
      logoSrc: logoSrc(attachment),
    });

    const { error } = await resend.emails.send({
      from: campaignFromAddress(),
      to: recipient.email,
      replyTo: await inboxAddress(),
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      headers: unsubscribeHeaders(recipient.unsubscribeToken),
      attachments: attachment
        ? [
            {
              filename: attachment.filename,
              content: attachment.content,
              contentType: attachment.contentType,
              contentId: attachment.contentId,
            },
          ]
        : undefined,
    });

    // No address in the log — counts and reasons only.
    if (error) console.error(`[bag-reminder] rejected: ${error.message}`);
  } catch (cause) {
    console.error(
      "[bag-reminder] threw:",
      cause instanceof Error ? cause.message : "unknown error",
    );
  }
}
