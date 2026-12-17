import type { Locale } from "@/src/lib/i18n/config";

/**
 * The photograph at the top of each good-news and brand letter
 * (prompts/email-redesign.md, decision 7).
 *
 * Fixed here for now. `prompts/email-banners-admin.md` (migration 0118) moves
 * these into an `"EmailBanner"` table the house edits in the admin; when it
 * does, `emailBanner()` is the one function that changes.
 *
 * Letters that are deliberately quiet — cancelled, refunded, payment not
 * completed, enquiry received, bag reminder — have no key here.
 */
export type EmailBannerKey =
  | "order_confirmed"
  | "order_shipped"
  | "order_delivered"
  | "order_feedback"
  | "account_welcome"
  | "invitation"
  | "private_code"
  | "inner_circle_welcome";

const CLOUD = "https://res.cloudinary.com/co1xzkhf/image/upload";
/** 2× the 600×330 slot, re-encoded as JPEG: some mail clients cannot show WebP. */
const T = "c_fill,g_auto,w_1200,h_660,q_auto:good,f_jpg";

const BANNERS: Record<EmailBannerKey, { file: string; alt: Record<Locale, string>; caption?: Record<Locale, string> }> = {
  order_confirmed: {
    file: "hero-onyx_night.webp",
    alt: { en: "A bottle of KHEM Onyx Night", ar: "زجاجة ONYX NIGHT من كِيم" },
  },
  order_shipped: {
    file: "craftsmanship-packaging.jpg",
    alt: { en: "A KHEM box opened, the bottle in tissue with a wax-sealed card", ar: "علبة كِيم مفتوحة، والزجاجة في ورق رقيق مع بطاقة مختومة بالشمع" },
    caption: { en: "Wrapped and sealed in Cairo", ar: "غُلّفت وخُتمت في القاهرة" },
  },
  order_delivered: {
    file: "hero-ivory_temple.webp",
    alt: { en: "A bottle of KHEM Ivory Temple in soft light", ar: "زجاجة IVORY TEMPLE من كِيم في ضوء ناعم" },
  },
  order_feedback: {
    file: "ingredients-card-Frankincense.webp",
    alt: { en: "Frankincense resin", ar: "راتنج اللبان" },
  },
  account_welcome: {
    file: "Inside-the-Atelier.jpg",
    alt: { en: "The KHEM atelier: a perfumer weighing raw materials", ar: "مشغل كِيم: صانع عطور يزن المواد الخام" },
    caption: { en: "The atelier, Cairo", ar: "المشغل، القاهرة" },
  },
  invitation: {
    file: "HERITAGE-QUOTE-BAND.webp",
    alt: { en: "Carved temple columns in warm light", ar: "أعمدة معبد منقوشة في ضوء دافئ" },
  },
  private_code: {
    file: "hero-crimson_sun.webp",
    alt: { en: "A bottle of KHEM Crimson Sun in warm red light", ar: "زجاجة CRIMSON SUN من كِيم في ضوء أحمر دافئ" },
  },
  inner_circle_welcome: {
    file: "temple-passage-sets-closing.webp",
    alt: { en: "A lit passage between carved temple walls", ar: "ممر مضاء بين جدران معبد منقوشة" },
  },
};

/** Every key, in the order the admin lists them. */
export const EMAIL_BANNER_KEYS: readonly EmailBannerKey[] = [
  "order_confirmed",
  "order_shipped",
  "order_delivered",
  "order_feedback",
  "account_welcome",
  "invitation",
  "private_code",
  "inner_circle_welcome",
];

/** One saved row from `"EmailBanner"` (0118), as the admin wrote it. */
export interface EmailBannerSetting {
  imageUrl: string;
  alt: string;
  alt_ar: string;
  enabled: boolean;
}

/**
 * The saved rows, set by `primeEmailBanners()` (src/services/email-banners.ts)
 * just before a letter is built. Letters are built synchronously, so the read
 * happens once at the sender's async boundary and lands here.
 *
 * Empty — never read, or the read failed — means every letter uses its default
 * below. That is the whole fallback: a banner never stops a letter.
 */
let saved: ReadonlyMap<EmailBannerKey, EmailBannerSetting> = new Map();

export function setEmailBannerSettings(rows: ReadonlyMap<EmailBannerKey, EmailBannerSetting>): void {
  saved = rows;
}

/** The Cloudinary original rewritten to the 600×330 slot at 2×, as JPEG. */
export function emailBannerSrc(originalUrl: string): string {
  return originalUrl.includes("/image/upload/")
    ? originalUrl.replace("/image/upload/", `/image/upload/${T}/`)
    : originalUrl;
}

/** The code default for a key — what 0118 seeded, and what shows if the table is unreadable. */
export function defaultEmailBanner(key: EmailBannerKey): EmailBannerSetting {
  const banner = BANNERS[key];
  return {
    imageUrl: `${CLOUD}/${banner.file}`,
    alt: banner.alt.en,
    alt_ar: banner.alt.ar,
    enabled: true,
  };
}

/**
 * The banner for a letter, or `null` when the house switched it off.
 * The caption stays in code: it describes the default photograph, so it is
 * dropped as soon as the photograph is replaced.
 */
export function emailBanner(
  key: EmailBannerKey,
  locale: Locale,
): { src: string; alt: string; caption?: string } | null {
  const row = saved.get(key);
  if (row) {
    if (!row.enabled) return null;
    const isDefault = row.imageUrl === defaultEmailBanner(key).imageUrl;
    return {
      src: emailBannerSrc(row.imageUrl),
      alt: locale === "ar" ? row.alt_ar : row.alt,
      caption: isDefault ? BANNERS[key].caption?.[locale] : undefined,
    };
  }

  const banner = BANNERS[key];
  return {
    src: `${CLOUD}/${T}/${banner.file}`,
    alt: banner.alt[locale],
    caption: banner.caption?.[locale],
  };
}

/** A product photo at thumbnail size (64×84 shown, 2× delivered). */
export function emailThumbnail(url: string | null): string | null {
  if (!url) return null;
  if (url.includes("res.cloudinary.com/") && url.includes("/image/upload/")) {
    return url.replace("/image/upload/", "/image/upload/c_fill,g_auto,w_128,h_168,q_auto:good,f_jpg/");
  }
  return url.startsWith("https://") ? url : null;
}
