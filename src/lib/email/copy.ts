/**
 * Prose for the customer-facing emails, per locale.
 *
 * Deliberately *not* in `src/lib/i18n/dictionaries/*`: those ship to the
 * browser in every page bundle, and email copy is read exclusively by the
 * server. Keeping it here costs the visitor nothing.
 *
 * Typed as `Record<Locale, …>`, so adding a third language is a compile error
 * until it is translated rather than a silent fallback to English.
 *
 * Every string here is trusted, author-written content — it is interpolated
 * into HTML without escaping. Visitor input never appears in this file, and
 * must never be added to it.
 */

import type { Locale } from "@/src/lib/i18n/config";
import { HOUSE_EMAIL } from "@/src/constants/contact";

export interface AcknowledgementCopy {
  /** Inbox subject line. Fixed per locale — never built from user input. */
  subject: string;
  /** Preview text shown beside the subject in most clients. */
  preheader: string;
  eyebrow: string;
  /** Supports `{name}`. */
  headline: string;
  intro: string;
  /** Sets expectations, and must match what the site promises. */
  timing: string;
  quoteLabel: string;
  subjectLabel: string;
  cta: string;
  signoff: string;
  /** The reply-by panel. Supports `{date}` in `expectBy`. */
  expectLabel: string;
  expectBy: string;
  /** Pointer to the answers that exist already. */
  whileYouWait: string;
  whileYouWaitLink: string;
}

export interface WelcomeCopy {
  subject: string;
  preheader: string;
  eyebrow: string;
  headline: string;
  intro: string;
  benefits: string[];
  cta: string;
  signoff: string;
  /** Sentence introducing the unsubscribe link. The link text is separate. */
  unsubscribe: string;
  /** The anchor's own words, so the URL never appears as bare text. */
  unsubscribeLink: string;
}

export interface SignatureCopy {
  house: string;
  tagline: string;
  officialHouse: string;
  /** Alt text for the seal, for the many clients that block images. */
  logoAlt: string;
  rights: string;
  junkNotice: string;
  /** Help line above the footer: "Questions? Write to" + the address. */
  helpLead: string;
  /** Who answers, and when. Must match the contact page. */
  helpWho: string;
  deliveryReturns: string;
  contact: string;
  account: string;
  /** Under the sign-off: "The House of KHEM, Cairo". */
  house2: string;
}

export const ACKNOWLEDGEMENT_COPY: Record<Locale, AcknowledgementCopy> = {
  en: {
    subject: "We have received your message — KHEM",
    preheader: "Your enquiry has reached the house. A reply follows shortly.",
    eyebrow: "Enquiry Received",
    headline: "Thank you, {name}.",
    intro:
      "Your message has reached the house and is with our team in Cairo. Every enquiry is read by a person, not a machine.",
    // Matches the "within 24 hours" line on the contact page. If one changes,
    // both change — an acknowledgement that promises more than the site does
    // is how a support backlog becomes a complaint.
    timing:
      "You can expect a considered reply within 24 hours, Sunday through Thursday.",
    quoteLabel: "Your message",
    subjectLabel: "Subject",
    cta: "Explore The Collections",
    signoff: "With warm regards,",
    expectLabel: "Expect a reply",
    expectBy: "By {date}",
    whileYouWait: "While you wait, the answers to the most common questions are in",
    whileYouWaitLink: "Delivery & Returns",
  },
  ar: {
    subject: "لقد استلمنا رسالتك — كِيم",
    preheader: "وصلت رسالتك إلى الدار، وسيصلك الرد قريبًا.",
    eyebrow: "تم استلام الرسالة",
    headline: "شكرًا لك، {name}.",
    intro:
      "وصلت رسالتك إلى الدار وهي الآن بين يدي فريقنا في القاهرة. كل رسالة يقرأها إنسان، لا آلة.",
    timing: "يصلك ردٌّ وافٍ خلال 24 ساعة، من الأحد إلى الخميس.",
    quoteLabel: "رسالتك",
    subjectLabel: "الموضوع",
    cta: "اكتشف المجموعات",
    signoff: "مع أطيب التحيات،",
    expectLabel: "موعد الرد المتوقع",
    expectBy: "بحلول {date}",
    whileYouWait: "وإلى أن نرد، تجد إجابات أكثر الأسئلة شيوعًا في صفحة",
    whileYouWaitLink: "التوصيل والإرجاع",
  },
};

export const WELCOME_COPY: Record<Locale, WelcomeCopy> = {
  en: {
    subject: "Welcome to the Inner Circle — KHEM",
    preheader: "You are on the list. Here is what it brings you.",
    eyebrow: "The Inner Circle",
    headline: "Welcome to the Inner Circle.",
    intro:
      "Thank you for joining. You now hear from the house before anyone else: new fragrances, small releases and what we are working on in the atelier.",
    benefits: [
      "First word on new fragrances, before anyone else.",
      "Private consultations, to find the fragrance that is yours.",
      "Notes from the atelier on raw materials and where they come from.",
    ],
    cta: "Discover The House",
    signoff: "With warm regards,",
    // The link is now real — `supabase/sql/0025_newsletter.sql` gave every
    // subscriber a token and `/unsubscribe` honours it. Until this phase
    // removal was a human action, and the copy said so rather than offering a
    // one-click link that quietly did nothing.
    unsubscribe: "Wish to step away? You can leave the Inner Circle at any time:",
    unsubscribeLink: "Unsubscribe",
  },
  ar: {
    subject: "أهلًا بك في الدائرة الخاصة — كِيم",
    preheader: "أنت الآن ضمن القائمة. إليك ما تمنحك إياه.",
    eyebrow: "الدائرة الخاصة",
    headline: "أهلًا بك في الدائرة الخاصة.",
    intro:
      "شكرًا لانضمامك. أصبحت الآن تسمع من الدار قبل أي أحد: العطور الجديدة، والإصدارات المحدودة، وما نعمل عليه في المشغل.",
    benefits: [
      "أول من يعلم بالعطور الجديدة، قبل أي أحد.",
      "استشارات خاصة، لتجد العطر الذي يشبهك.",
      "رسائل من المشغل عن المواد الخام ومصادرها.",
    ],
    cta: "تعرّف على الدار",
    signoff: "مع أطيب التحيات،",
    unsubscribe: "ترغب في إلغاء الاشتراك؟ يمكنك مغادرة الدائرة الخاصة في أي وقت:",
    unsubscribeLink: "إلغاء الاشتراك",
  },
};

export const SIGNATURE_COPY: Record<Locale, SignatureCopy> = {
  en: {
    house: "KHEM Perfumes",
    tagline: "Essence of Heritage",
    officialHouse: "Official House",
    logoAlt: "KHEM — Essence of Heritage",
    // City only, by the house's choice (2026-11-23): identifies the sender
    // without publishing an address.
    rights: "KHEM Perfumes · Cairo, Egypt",
    junkNotice: `If this letter reached your Junk folder, mark it “Not junk” and add ${HOUSE_EMAIL} to your contacts, so your order updates always arrive.`,
    helpLead: "Questions? Write to",
    helpWho: "A person in Cairo replies within 24 hours, Sunday to Thursday.",
    deliveryReturns: "Delivery & Returns",
    contact: "Contact",
    account: "Your Account",
    house2: "The House of KHEM, Cairo",
  },
  ar: {
    house: "عطور كِيم",
    tagline: "جوهر التراث",
    officialHouse: "الموقع الرسمي",
    logoAlt: "كِيم — جوهر التراث",
    rights: "عطور كِيم · القاهرة، مصر",
    junkNotice: `إذا وصلتك هذه الرسالة في مجلد الرسائل غير المرغوب فيها، يُرجى تحديدها كـ «ليست رسالة غير مرغوب فيها» وإضافة ${HOUSE_EMAIL} إلى جهات الاتصال حتى تصلك تحديثات طلبك دائمًا.`,
    helpLead: "لديك سؤال؟ اكتب إلينا على",
    helpWho: "يرد عليك أحد أفراد فريقنا في القاهرة خلال 24 ساعة، من الأحد إلى الخميس.",
    deliveryReturns: "التوصيل والإرجاع",
    contact: "تواصل معنا",
    account: "حسابك",
    house2: "دار كِيم، القاهرة",
  },
};
