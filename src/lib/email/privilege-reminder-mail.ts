import "server-only";

import { ARABIC_INTL_LOCALE } from "@/src/lib/format";
import { LOCALE_DIRECTION, localizePath, type Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { SHOP_TIME_ZONE } from "@/src/lib/shop-time";
import { getSocialProfiles } from "@/src/services/contact";
import type { PrivilegeReminderRecipient } from "@/src/services/privilege-reminders";
import type { SocialProfile } from "@/src/types/contact";

import { campaignFromAddress, inboxAddress } from "./addresses";
import { codeBlock, cta, inlineLink, label, noDetect, paraHtml, picks, signoff } from "./blocks";
import { getEmailClient } from "./client";
import { SIGNATURE_COPY } from "./copy";
import { escapeHtml, stripHeaderBreaks } from "./escape";
import { luxuryShell } from "./layout";
import { logoAttachment, logoSrc } from "./logo";
import { privateCodeWorth } from "./private-code-mail";
import { unsubscribeHeaders, unsubscribeUrlFor } from "./send-campaign-mail";
import type { EmailPayload } from "./templates";
import { ACCOUNT_LETTER_EXTRAS } from "./welcome-copy";

/**
 * "Your privilege ends soon" — one letter about three days before an unused
 * personal code expires (prompts/privilege-ending-reminder.md, 0119).
 *
 * Quiet, like every reminder: no banner, no countdown, no "last chance". It
 * names the exact day and time the code closes, shows the code and what it is
 * worth, and offers two bottles to begin with. A marketing letter: campaign
 * sender, List-Unsubscribe, and the grant's own unsubscribe link.
 */

interface PrivilegeReminderCopy {
  /** Supports `{weekday}`. */
  subject: string;
  /** Supports `{worth}`, `{date}`. */
  preheader: string;
  eyebrow: string;
  /** Supports `{weekday}`. */
  headline: string;
  /** Supports `{name}`, `{date}`, `{time}`. */
  intro: string;
  introNoName: string;
  codeLabel: string;
  how: string;
  picksLabel: string;
  cta: string;
  signoff: string;
  why: string;
  unsubscribe: string;
}

const COPY: Record<Locale, PrivilegeReminderCopy> = {
  en: {
    subject: "Your KHEM privilege ends on {weekday}",
    preheader: "{worth}, until {date}.",
    eyebrow: "A Gentle Reminder",
    headline: "Your privilege ends on {weekday}.",
    intro:
      "{name}, the code we set aside for you is still unused. It closes on {date} at {time}, Cairo time.",
    introNoName:
      "The code we set aside for you is still unused. It closes on {date} at {time}, Cairo time.",
    codeLabel: "Your private code",
    how: "Enter it at checkout, or find it waiting in your account.",
    picksLabel: "Two to begin with",
    cta: "Use My Privilege",
    signoff: "With warm regards,",
    why: "You are receiving this because a KHEM code in your name is about to expire. We send this once, and you can stop these letters at any time.",
    unsubscribe: "Unsubscribe",
  },
  ar: {
    subject: "امتيازك من كِيم ينتهي يوم {weekday}",
    preheader: "{worth}، حتى {date}.",
    eyebrow: "تذكير لطيف",
    headline: "امتيازك ينتهي يوم {weekday}.",
    intro: "{name}، الرمز الذي خصّصناه لك لم يُستخدم بعد. ينتهي في {date} الساعة {time} بتوقيت القاهرة.",
    introNoName: "الرمز الذي خصّصناه لك لم يُستخدم بعد. ينتهي في {date} الساعة {time} بتوقيت القاهرة.",
    codeLabel: "رمزك الخاص",
    how: "أدخله عند إتمام الطلب، أو تجده في انتظارك في حسابك.",
    picksLabel: "عطران للبداية",
    cta: "استخدم امتيازك",
    signoff: "مع أطيب التحيات،",
    why: "تصلك هذه الرسالة لأن رمزًا باسمك لدى كِيم على وشك الانتهاء. نرسلها مرة واحدة، ويمكنك إيقاف هذه الرسائل في أي وقت.",
    unsubscribe: "إلغاء الاشتراك",
  },
};

function cairo(iso: string, locale: Locale, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale === "ar" ? ARABIC_INTL_LOCALE : "en-GB", {
    timeZone: SHOP_TIME_ZONE,
    ...options,
  }).format(new Date(iso));
}

export function privilegeReminderEmail({
  recipient,
  socials,
  logoSrc: logo,
}: {
  recipient: PrivilegeReminderRecipient;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}): EmailPayload {
  const locale = recipient.locale;
  const copy = COPY[locale];
  const extra = ACCOUNT_LETTER_EXTRAS[locale];
  const align = LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";

  const weekday = cairo(recipient.endsAt, locale, { weekday: "long" });
  const date = cairo(recipient.endsAt, locale, { weekday: "long", day: "numeric", month: "long" });
  const time = cairo(recipient.endsAt, locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const worth = privateCodeWorth(
    {
      kind: recipient.kind,
      value: recipient.value,
      minimumOrderInCents: recipient.minimumOrderInCents,
      appliesToAll: recipient.appliesToAll,
    },
    locale,
  );

  const name = recipient.firstName?.trim().split(/\s+/)[0] ?? "";
  const intro = interpolate(name ? copy.intro : copy.introNoName, { name, date, time });
  const headline = interpolate(copy.headline, { weekday });
  const collections = `${SITE_URL}${localizePath(locale, "/collections")}`;
  const unsubscribeUrl = unsubscribeUrlFor(recipient.unsubscribeToken);

  const body = [
    // The day and time are made undetectable so apps do not turn them into
    // calendar links; the customer's name is escaped like everything else.
    paraHtml(noDetect(escapeHtml(intro)), align),
    codeBlock(copy.codeLabel, recipient.code, worth, copy.how),
    label(copy.picksLabel, align),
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
    signoff(copy.signoff, SIGNATURE_COPY[locale].house2, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: interpolate(copy.preheader, { worth, date }),
    eyebrow: copy.eyebrow,
    headline,
    body,
    socials,
    logoSrc: logo,
    footerNotes: [`${escapeHtml(copy.why)} ${inlineLink(copy.unsubscribe, unsubscribeUrl)}`],
  });

  const text = [
    headline,
    "",
    intro,
    "",
    `${copy.codeLabel}: ${recipient.code}`,
    worth,
    copy.how,
    "",
    `${copy.cta}: ${collections}`,
    "",
    copy.signoff,
    SIGNATURE_COPY[locale].house2,
    SITE_URL,
    "",
    copy.why,
    unsubscribeUrl,
  ].join("\n");

  return { subject: stripHeaderBreaks(interpolate(copy.subject, { weekday })), html, text };
}

/** Called only by the `privilege-reminders` cron, after the claim. Never throws. */
export async function sendPrivilegeReminder(recipient: PrivilegeReminderRecipient): Promise<void> {
  const resend = getEmailClient();
  if (!resend) {
    console.warn("[privilege-reminder] RESEND_API_KEY is not set; reminder not sent.");
    return;
  }

  try {
    const [socials, attachment] = await Promise.all([getSocialProfiles(), logoAttachment()]);
    const payload = privilegeReminderEmail({ recipient, socials, logoSrc: logoSrc(attachment) });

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

    // No address in the log — reasons only.
    if (error) console.error(`[privilege-reminder] rejected: ${error.message}`);
  } catch (cause) {
    console.error(
      "[privilege-reminder] threw:",
      cause instanceof Error ? cause.message : "unknown error",
    );
  }
}
