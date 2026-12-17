/**
 * Render every customer letter, in English and Arabic, from fixed sample data
 * (prompts/email-redesign.md).
 *
 *     npm run email:preview
 *
 * Writes `.email-preview/<letter>-<locale>.html` and an `index.html` that lists
 * them, then prints each letter's size. Fails when any letter is over 90 KB —
 * Gmail clips a message at 102 KB and hides the rest behind "View entire
 * message", which would cut off the footer and the unsubscribe line.
 *
 * Nothing is sent and nothing is read from the database. The sample order is
 * KHEM-2027-1024 for "Laila", as in the mockup.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { bagReminderEmail } from "../src/lib/email/bag-reminder-mail";
import { campaignEmail } from "../src/lib/email/campaign-template";
import {
  customerFeedbackEmail,
  customerOrderEmail,
  customerPaymentReminderEmail,
  newOrderNotificationEmail,
} from "../src/lib/email/order-templates";
import { privateCodeEmail } from "../src/lib/email/private-code-mail";
import { privilegeReminderEmail } from "../src/lib/email/privilege-reminder-mail";
import {
  enquiryAcknowledgementEmail,
  enquiryEmail,
  newsletterEmail,
  newsletterWelcomeEmail,
} from "../src/lib/email/templates";
import { accountWelcomeEmail, invitationEmail } from "../src/lib/email/welcome-templates";
import type { Locale } from "../src/lib/i18n/config";
import type { OrderFeedbackRecord, OrderMailRecord } from "../src/services/orders";
import type { SocialProfile } from "../src/types/contact";

const OUT = path.join(process.cwd(), ".email-preview");
const LIMIT_BYTES = 90 * 1024;
const CLOUD = "https://res.cloudinary.com/co1xzkhf/image/upload";

const socials = [
  { id: "instagram", url: "https://www.instagram.com/" },
  { id: "facebook", url: "https://www.facebook.com/" },
  { id: "pinterest", url: "https://www.pinterest.com/" },
] as unknown as SocialProfile[];

function order(locale: Locale, overrides: Partial<OrderMailRecord> = {}): OrderMailRecord {
  const placed = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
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
    placedAt: placed,
    items: [
      { productName: "Onyx Night", quantity: 1, priceInCents: 147000, productSlug: "onyx-night" },
      { productName: "Sapphire", quantity: 1, priceInCents: 84000, productSlug: "sapphire" },
    ],
    gifts: [
      {
        productSlug: "onyx-night",
        recipient: locale === "ar" ? "يوسف" : "Youssef",
        message: locale === "ar" ? "لأمسياتك المفضلة.\nعيد ميلاد سعيد. — ل." : "For the evenings you like best.\nHappy birthday. — L.",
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

type Letter = { key: string; name: string; build: (locale: Locale) => { subject: string; html: string } };

const letters: Letter[] = [
  { key: "order-confirmed", name: "Order confirmed", build: (l) => customerOrderEmail({ order: order(l), kind: "confirmation", socials }) },
  {
    key: "order-confirmed-cash",
    name: "Order confirmed (cash)",
    build: (l) => customerOrderEmail({ order: order(l, { paymentMethod: "CASH", paymentStatus: "UNPAID", gifts: [] }), kind: "confirmation", socials }),
  },
  { key: "order-shipped", name: "On its way", build: (l) => customerOrderEmail({ order: order(l, { status: "SHIPPED" }), kind: "shipped", socials }) },
  { key: "order-delivered", name: "Delivered", build: (l) => customerOrderEmail({ order: order(l, { status: "DELIVERED" }), kind: "delivered", socials }) },
  {
    key: "order-feedback",
    name: "A day later",
    build: (l) =>
      customerFeedbackEmail({
        order: { ...order(l, { status: "DELIVERED", gifts: [] }), linkable: { "onyx-night": "SIGNATURE", sapphire: "GEMSTONE" } } as unknown as OrderFeedbackRecord,
        socials,
      }),
  },
  { key: "order-cancelled", name: "Cancelled", build: (l) => customerOrderEmail({ order: order(l, { status: "CANCELLED" }), kind: "cancelled", socials }) },
  { key: "order-refunded", name: "Refunded", build: (l) => customerOrderEmail({ order: order(l, { status: "REFUNDED", paymentStatus: "REFUNDED" }), kind: "refunded", socials }) },
  {
    key: "payment-not-completed",
    name: "Payment not completed",
    build: (l) =>
      customerPaymentReminderEmail({
        order: order(l, { status: "CANCELLED", paymentStatus: "UNPAID", gifts: [] }),
        restoreHref: "https://khemperfumes.com/cart?restore=KHEM-2027-1024&t=1&sig=sample",
        socials,
      }),
  },
  {
    key: "account-welcome",
    name: "Welcome to the House",
    build: (l) => accountWelcomeEmail({ locale: l, firstName: l === "ar" ? "ليلى" : "Laila", code: "WELCOME20", expiresAt: "2027-01-15T00:00:00Z", socials }),
  },
  { key: "invitation", name: "Private invitation", build: (l) => invitationEmail({ locale: l, url: "https://khemperfumes.com/sign-up?__clerk_ticket=sample", expiresInDays: 7, socials }) },
  {
    key: "private-code",
    name: "A private code",
    build: (l) =>
      privateCodeEmail({
        locale: l,
        firstName: l === "ar" ? "ليلى" : "Laila",
        code: "LAILA15",
        terms: { kind: "PERCENTAGE", value: 15, minimumOrderInCents: 100000, appliesToAll: true },
        expiresAt: "2026-12-31T00:00:00Z",
        note: l === "ar" ? "شكرًا لصبرك في توصيلك الأخير." : "Thank you for your patience with your last delivery.",
        socials,
      }),
  },
  {
    key: "inner-circle",
    name: "Inner Circle welcome",
    build: (l) => newsletterWelcomeEmail(l, socials, "https://khemperfumes.com/unsubscribe?token=sample", { code: "CIRCLE10", expiresAt: null }),
  },
  {
    key: "bag-reminder",
    name: "You left something behind",
    build: (l) =>
      bagReminderEmail({
        recipient: {
          bagId: "sample",
          email: "laila@example.com",
          firstName: l === "ar" ? "ليلى" : "Laila",
          locale: l,
          unsubscribeToken: "sample-token-sample-token",
          items: [{ name: "Ivory Temple", volumeMl: 100, quantity: 1, imageUrl: `${CLOUD}/v1797147134/bottle-box-ivory-temple-body.webp` }],
        },
        bagHref: "https://khemperfumes.com/cart?bag=sample&t=1&sig=sample",
        socials,
      }),
  },
  {
    key: "privilege-ending",
    name: "Your privilege ends soon",
    build: (l) =>
      privilegeReminderEmail({
        recipient: {
          email: "laila@example.com",
          firstName: l === "ar" ? "ليلى" : "Laila",
          locale: l,
          code: "WELCOME20",
          kind: "PERCENTAGE",
          value: 20,
          minimumOrderInCents: 0,
          appliesToAll: true,
          endsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
          unsubscribeToken: "sample-token-sample-token",
        },
        socials,
      }),
  },
  {
    key: "enquiry-received",
    name: "Enquiry received",
    build: (l) =>
      enquiryAcknowledgementEmail(
        {
          name: l === "ar" ? "ليلى" : "Laila",
          email: "laila@example.com",
          subject: "Gifting",
          message:
            l === "ar"
              ? "مرحبًا، أودّ إرسال هدية إلى والدتي في الإسكندرية يوم 24. هل يمكن التوصيل في يوم محدد؟"
              : "Hello, I would like to send a gift to my mother in Alexandria on the 24th. Can you deliver on a chosen day?",
        },
        l,
        socials,
      ),
  },
  {
    key: "campaign",
    name: "Campaign",
    build: (l) =>
      campaignEmail({
        locale: l,
        subject: l === "ar" ? "اللبان، ولماذا هو قلب ONYX NIGHT" : "Frankincense, and why it is the heart of Onyx Night",
        preheader: l === "ar" ? "رسائل من المشغل." : "Notes from the atelier. A three-minute read.",
        body:
          l === "ar"
            ? "كان اللبان يُحرق في المعابد المصرية عند الفجر.\n\nونمزجه مع البخور المدخّن والفلفل الأسود."
            : "Frankincense was burned in Egyptian temples at dawn.\n\nWe pair it with smoked incense and black pepper, then let it settle into a darker base.",
        heroUrl: `${CLOUD}/c_fill,g_auto,w_1200,h_660,q_auto:good,f_jpg/ingredients-card-Frankincense.webp`,
        heroAlt: "Frankincense resin",
        ctaLabel: l === "ar" ? "اكتشف ONYX NIGHT" : "Discover Onyx Night",
        ctaHref: "https://khemperfumes.com/perfume/onyx-night",
        discountCode: null,
        unsubscribeUrl: "https://khemperfumes.com/unsubscribe?token=sample",
        socials,
      }),
  },
];

const houseOnly: Letter[] = [
  { key: "packing-slip", name: "House: packing slip", build: () => newOrderNotificationEmail(order("en")) },
  {
    key: "house-enquiry",
    name: "House: new enquiry",
    build: () => enquiryEmail({ name: "Laila", email: "laila@example.com", subject: "Gifting", message: "Can you deliver on a chosen day?" }),
  },
  { key: "house-signup", name: "House: new subscriber", build: () => newsletterEmail("laila@example.com") },
];

mkdirSync(OUT, { recursive: true });

const rows: string[] = [];
let failed = false;

function write(file: string, name: string, subject: string, html: string): void {
  writeFileSync(path.join(OUT, file), html);
  const bytes = Buffer.byteLength(html);
  const over = bytes > LIMIT_BYTES;
  if (over) failed = true;
  console.log(`${over ? "✗" : "✓"} ${file.padEnd(34)} ${(bytes / 1024).toFixed(1).padStart(6)} KB  ${subject}`);
  rows.push(
    `<li><a href="${file}" target="view">${name}</a> <small>${(bytes / 1024).toFixed(1)} KB${over ? " — over limit" : ""}</small></li>`,
  );
}

for (const letter of letters) {
  for (const locale of ["en", "ar"] as const) {
    const payload = letter.build(locale);
    write(`${letter.key}-${locale}.html`, `${letter.name} · ${locale.toUpperCase()}`, payload.subject, payload.html);
  }
}
for (const letter of houseOnly) {
  const payload = letter.build("en");
  write(`${letter.key}.html`, letter.name, payload.subject, payload.html);
}

writeFileSync(
  path.join(OUT, "index.html"),
  `<!doctype html><meta charset="utf-8"><title>KHEM letters</title>
<style>body{margin:0;display:grid;grid-template-columns:260px 1fr;height:100vh;font:14px -apple-system,sans-serif;background:#09090a;color:#ddd}
ul{list-style:none;margin:0;padding:16px;overflow:auto}li{margin:0 0 8px}a{color:#c8a96a;text-decoration:none}small{color:#777}
iframe{width:100%;height:100%;border:0;background:#050506}</style>
<ul>${rows.join("")}</ul><iframe name="view" src="order-confirmed-en.html"></iframe>`,
);

console.log(`\n${OUT}/index.html`);
if (failed) {
  console.error("One or more letters are over 90 KB.");
  process.exit(1);
}
