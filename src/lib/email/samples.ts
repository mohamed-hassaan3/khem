import type { Locale } from "@/src/lib/i18n/config";
import type { OrderFeedbackRecord, OrderMailRecord } from "@/src/services/orders";
import type { SocialProfile } from "@/src/types/contact";

import type { EmailBannerKey } from "./banners";
import { customerFeedbackEmail, customerOrderEmail } from "./order-templates";
import { privateCodeEmail } from "./private-code-mail";
import { newsletterWelcomeEmail, type EmailPayload } from "./templates";
import { accountWelcomeEmail, invitationEmail } from "./welcome-templates";

/**
 * Fixed sample data for letters that are rendered without a real customer:
 * `npm run email:preview`, and "Send me a test" in Admin → Content → Emails.
 *
 * Order KHEM-2027-1024 for "Laila", as in the approved mockup. Nothing here is
 * read from the database, and no link in a sample grants anything.
 */

const CLOUD = "https://res.cloudinary.com/co1xzkhf/image/upload";

export function sampleOrder(locale: Locale, overrides: Partial<OrderMailRecord> = {}): OrderMailRecord {
  return {
    id: "sample",
    orderNumber: "KHEM-2027-1024",
    customerName: locale === "ar" ? "ليلى منصور" : "Laila Mansour",
    customerEmail: "laila@example.com",
    customerPhone: "+20 10 0000 0000",
    clerkUserId: "user_sample",
    status: "PROCESSING",
    paymentMethod: "CARD",
    paymentStatus: "PAID",
    locale,
    subtotalInCents: 231000,
    shipInCents: 0,
    totalInCents: 231000,
    trackingCode: "KH-88213",
    shipLine1: "14 El Sheikh El Marsafy St",
    shipLine2: "Zamalek",
    shipCity: "Cairo",
    shipState: null,
    shipPostalCode: null,
    shipCountry: "EG",
    note: null,
    placedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    items: [
      { productName: "Onyx Night", quantity: 1, priceInCents: 147000, productSlug: "onyx-night" },
      { productName: "Sapphire", quantity: 1, priceInCents: 84000, productSlug: "sapphire" },
    ],
    gifts: [
      {
        productSlug: "onyx-night",
        recipient: locale === "ar" ? "يوسف" : "Youssef",
        message:
          locale === "ar"
            ? "لأمسياتك المفضلة.\nعيد ميلاد سعيد. — ل."
            : "For the evenings you like best.\nHappy birthday. — L.",
        wrapped: true,
        sortOrder: 0,
      },
    ],
    facts: {
      "onyx-night": {
        imageUrl: `${CLOUD}/v1797147135/bottle-box-onyx-night-body.webp`,
        collection: { en: "Signature", ar: "سيجنتشر" },
        concentration: "EAU_DE_PARFUM",
        productType: "PERFUME",
        volumeMl: 100,
        sku: "KH-SIG-ONX-100",
      },
      sapphire: {
        imageUrl: `${CLOUD}/v1791364942/sapphire-bottle.jpg`,
        collection: { en: "Gemstone", ar: "الأحجار الكريمة" },
        concentration: "EAU_DE_PARFUM",
        productType: "PERFUME",
        volumeMl: 50,
        sku: "KH-GEM-SAP-50",
      },
    },
    ...overrides,
  } as OrderMailRecord;
}

export function sampleFeedbackOrder(locale: Locale): OrderFeedbackRecord {
  return {
    ...sampleOrder(locale, { status: "DELIVERED", gifts: [] }),
    linkable: { "onyx-night": "SIGNATURE", sapphire: "GEMSTONE" },
  } as unknown as OrderFeedbackRecord;
}

/** The letter a banner belongs to, built from sample data. */
export function sampleLetterForBanner(
  key: EmailBannerKey,
  locale: Locale,
  socials: readonly SocialProfile[],
): EmailPayload {
  const name = locale === "ar" ? "ليلى" : "Laila";
  switch (key) {
    case "order_confirmed":
      return customerOrderEmail({ order: sampleOrder(locale), kind: "confirmation", socials });
    case "order_shipped":
      return customerOrderEmail({ order: sampleOrder(locale, { status: "SHIPPED" }), kind: "shipped", socials });
    case "order_delivered":
      return customerOrderEmail({ order: sampleOrder(locale, { status: "DELIVERED" }), kind: "delivered", socials });
    case "order_feedback":
      return customerFeedbackEmail({ order: sampleFeedbackOrder(locale), socials });
    case "account_welcome":
      return accountWelcomeEmail({ locale, firstName: name, code: "WELCOME20", expiresAt: null, socials });
    case "invitation":
      return invitationEmail({ locale, url: "https://khemperfumes.com/sign-up", expiresInDays: 7, socials });
    case "private_code":
      return privateCodeEmail({
        locale,
        firstName: name,
        code: "SAMPLE15",
        terms: { kind: "PERCENTAGE", value: 15, minimumOrderInCents: 0, appliesToAll: true },
        expiresAt: null,
        note: null,
        socials,
      });
    case "inner_circle_welcome":
      return newsletterWelcomeEmail(locale, socials, "https://khemperfumes.com/unsubscribe", null);
  }
}
