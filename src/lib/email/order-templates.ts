/**
 * The order emails (prompts/email-redesign.md).
 *
 * Two audiences, two formats:
 *
 *  - **The customer** gets the house letter: masthead, progress line, bottles
 *    with their photos, and the footer — built only from `./blocks.ts` inside
 *    `luxuryShell()`.
 *  - **The house** gets the packing slip: dense, English, no seal, the gift
 *    flag on top and the card text to copy by hand.
 *
 * ## Escaping
 *
 * Everything from `./order-copy.ts` is trusted author prose. Everything from an
 * `"Order"` row — names, addresses, notes, gift text, even product names — is
 * escaped, either here or by the block that prints it (blocks escape every
 * plain-string parameter; only `…Html` parameters are trusted).
 */

import { formatPrice } from "@/src/lib/format";
import { localizePath, LOCALE_DIRECTION, type Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { ACCOUNT_PATHS, productHref } from "@/src/lib/routes";
import type { OrderFeedbackRecord, OrderMailRecord } from "@/src/services/orders";
import type { CollectionKind } from "@/src/types/catalog";
import type { SocialProfile } from "@/src/types/contact";

import { emailBanner, emailThumbnail } from "./banners";
import {
  type Align,
  callout,
  cta,
  giftCard,
  inlineLink,
  itemRow,
  label,
  list,
  ltr,
  noDetect,
  para,
  progress,
  promises,
  signoff,
  small,
  T,
  totals,
  twoCols,
  SANS,
  DISPLAY,
} from "./blocks";
import { expectedDelivery } from "./dates";
import { escapeHtml } from "./escape";
import { luxuryShell } from "./layout";
import {
  FEEDBACK_COPY,
  FEEDBACK_SUBJECT_ONE,
  ORDER_COPY,
  ORDER_LABELS,
  ORDER_LETTER_COPY,
  PAYMENT_REMINDER_COPY,
  type OrderMailKind,
} from "./order-copy";
import type { EmailPayload } from "./templates";

function alignFor(locale: Locale): Align {
  return LOCALE_DIRECTION[locale] === "rtl" ? "right" : "left";
}

function firstNameOf(order: OrderMailRecord): string {
  // "Thank you, Laila" reads like a person wrote it; the full name reads like a database.
  return order.customerName.trim().split(/\s+/)[0] ?? "";
}

/** Customer text as safe HTML, line breaks kept. */
function multiline(text: string): string {
  return text
    .split("\n")
    .map((line) => escapeHtml(line))
    .join("<br />");
}

// ── Links ─────────────────────────────────────────────────────

/**
 * The customer's own order: the portal for an account holder (with the order
 * number as a fragment, so `<OrderCard>` scrolls into view), the confirmation
 * page for a guest. In the order's language.
 */
function orderHref(order: OrderMailRecord): string {
  if (order.clerkUserId) {
    return `${SITE_URL}${localizePath(order.locale, ACCOUNT_PATHS.orders)}#${order.orderNumber}`;
  }
  return `${SITE_URL}${localizePath(order.locale, "/checkout/confirmed")}?order=${encodeURIComponent(
    order.orderNumber,
  )}`;
}

function contactHref(locale: Locale): string {
  return `${SITE_URL}${localizePath(locale, "/contact")}`;
}

// ── Item lines ────────────────────────────────────────────────

/** "Signature · Eau de Parfum · 100 ml" — whatever is known, in the reader's language. */
function itemFacts(order: OrderMailRecord, slug: string, locale: Locale): string {
  const copy = ORDER_LETTER_COPY[locale];
  const facts = order.facts[slug];
  if (!facts) return "";

  const collection = facts.collection
    ? locale === "ar" && facts.collection.ar
      ? facts.collection.ar
      : facts.collection.en
    : null;

  // A mist's concentration is not what a reader needs; what it is, is.
  const kind =
    (facts.productType && copy.productTypes[facts.productType]) ||
    (facts.concentration && copy.concentrations[facts.concentration]) ||
    null;

  const size = facts.volumeMl ? `${facts.volumeMl} ${copy.ml}` : null;

  return [collection, kind, size].filter(Boolean).join(" · ");
}

/** The gold note on a line carrying a gift: who the card is for, or wrap only. */
function giftNote(order: OrderMailRecord, slug: string, locale: Locale): string | undefined {
  const copy = ORDER_LETTER_COPY[locale];
  const cards = order.gifts.filter((gift) => gift.productSlug === slug);
  if (cards.length === 0) return undefined;
  const withCard = cards.find((gift) => gift.message);
  if (withCard?.recipient) return interpolate(copy.giftNoteCard, { name: withCard.recipient });
  return copy.giftNoteWrap;
}

type RightColumn = "price" | "qty";

function itemRows(
  order: OrderMailRecord,
  locale: Locale,
  right: RightColumn,
  options: { gifts?: boolean } = {},
): string {
  const copy = ORDER_LETTER_COPY[locale];
  const align = alignFor(locale);

  return order.items
    .map((item) => {
      const facts = itemFacts(order, item.productSlug, locale);
      const qty = interpolate(copy.qty, { count: String(item.quantity) });
      return itemRow(
        {
          name: item.productName,
          meta: right === "price" ? [facts, qty].filter(Boolean) : [facts].filter(Boolean),
          right: right === "price" ? formatPrice(item.priceInCents * item.quantity) : qty,
          note: options.gifts ? giftNote(order, item.productSlug, locale) : undefined,
          imageUrl: emailThumbnail(order.facts[item.productSlug]?.imageUrl ?? null),
        },
        align,
      );
    })
    .join("");
}

function orderTotals(order: OrderMailRecord, locale: Locale): string {
  const labels = ORDER_LABELS[locale];
  const delivery = order.shipInCents === 0 ? labels.complimentary : formatPrice(order.shipInCents);
  return totals(
    [
      [labels.subtotal, formatPrice(order.subtotalInCents)],
      [labels.delivery, delivery],
      [ORDER_LETTER_COPY[locale].totalPaid, formatPrice(order.totalInCents)],
    ],
    alignFor(locale),
  );
}

// ── Confirmation pieces ───────────────────────────────────────

/** Each hand-written card, shown back exactly as it will be written. */
function giftCards(order: OrderMailRecord, locale: Locale): string {
  const written = [...order.gifts]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((gift) => gift.message);
  if (written.length === 0) return "";

  const copy = ORDER_LETTER_COPY[locale];
  const labels = ORDER_LABELS[locale];
  const align = alignFor(locale);

  const cards = written
    .map((gift) =>
      giftCard(
        gift.recipient ? interpolate(copy.yourCardFor, { name: gift.recipient }) : copy.yourCard,
        multiline(gift.message ?? ""),
        align,
      ),
    )
    .join("");

  const promise = order.gifts.some((gift) => gift.wrapped)
    ? labels.giftPromise
    : labels.giftPromiseCardOnly;

  return `${cards}<p style="margin:8px 0 26px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${T.muted};text-align:${align};">${escapeHtml(promise)}</p>`;
}

function addressHtml(order: OrderMailRecord): string {
  return [
    order.customerName,
    order.shipLine1,
    order.shipLine2,
    [order.shipCity, order.shipState].filter(Boolean).join(", "),
    [order.shipPostalCode, order.shipCountry].filter(Boolean).join(" "),
  ]
    .map((line) => line?.trim())
    .filter((line): line is string => Boolean(line))
    .map((line) => escapeHtml(line))
    .concat(order.customerPhone ? [ltr(order.customerPhone)] : [])
    .join("<br />");
}

/**
 * How it is paid. Money still owed is named only when it truly is: cash, not
 * yet paid, not yet delivered — a letter about a settled order never reads as a
 * second demand for payment.
 */
function paymentText(order: OrderMailRecord, locale: Locale): string {
  const copy = ORDER_LETTER_COPY[locale];
  if (order.paymentMethod === "CARD") return escapeHtml(copy.paidCard);
  const owing = order.paymentStatus !== "PAID" && order.status !== "DELIVERED";
  return owing
    ? escapeHtml(copy.cashDue).replace("{amount}", ltr(formatPrice(order.totalInCents)))
    : escapeHtml(copy.cashSettled);
}

/** The delivery date, or "arriving shortly" once that day has passed. */
function expectedValue(order: OrderMailRecord): string {
  const date = expectedDelivery(order.placedAt, order.locale);
  return noDetect(escapeHtml(date ?? ORDER_LETTER_COPY[order.locale].arrivingShortly));
}

// ── The five status letters ───────────────────────────────────

export interface CustomerOrderEmailInput {
  order: OrderMailRecord;
  kind: OrderMailKind;
  socials: readonly SocialProfile[];
  /** `cid:khem-logo` when the sender attached the mark. See `./logo.ts`. */
  logoSrc?: string;
}

/**
 * The customer's order letter, in all five of its moods. Language from
 * `order.locale` — the column written at checkout — because four of the five
 * are sent days later from an English-only dashboard.
 */
export function customerOrderEmail({
  order,
  kind,
  socials,
  logoSrc,
}: CustomerOrderEmailInput): EmailPayload {
  const locale = order.locale;
  const copy = ORDER_COPY[locale][kind];
  const letter = ORDER_LETTER_COPY[locale];
  const labels = ORDER_LABELS[locale];
  const align = alignFor(locale);

  const values = {
    name: firstNameOf(order),
    orderNumber: order.orderNumber,
    amount: formatPrice(order.totalInCents),
  };
  const subject = interpolate(copy.subject, values);
  const headline = interpolate(copy.headline, values);
  const intro = interpolate(copy.intro, values);

  let body: string[];
  let banner: ReturnType<typeof emailBanner> | null = null;

  switch (kind) {
    case "confirmation":
      banner = emailBanner("order_confirmed", locale);
      body = [
        progress(letter.progress, 0),
        para(intro, align),
        callout(letter.expected, expectedValue(order), escapeHtml(copy.detail), align),
        label(letter.yourSelection, align),
        itemRows(order, locale, "price", { gifts: true }),
        orderTotals(order, locale),
        giftCards(order, locale),
        twoCols(
          [
            { key: letter.deliveringTo, valueHtml: addressHtml(order) },
            { key: letter.payment, valueHtml: paymentText(order, locale) },
          ],
          align,
        ),
        promises(letter.promises, align),
        cta(copy.cta, orderHref(order), true),
        signoff(copy.signoff, letter.houseName, align),
      ];
      break;

    case "shipped": {
      banner = emailBanner("order_shipped", locale);
      const reference = order.trackingCode
        ? escapeHtml(letter.courierReference).replace("{code}", ltr(order.trackingCode))
        : escapeHtml(copy.detail);
      const owing = order.paymentMethod === "CASH" && order.paymentStatus !== "PAID";
      body = [
        progress(letter.progress, 2),
        para(intro, align),
        callout(letter.expected, expectedValue(order), reference, align),
        owing
          ? `<p style="margin:0 0 22px 0;font-family:${SANS};font-size:13.5px;line-height:1.8;color:${T.champagne};text-align:${align};">${paymentText(order, locale)}</p>`
          : "",
        label(letter.inThisParcel, align),
        itemRows(order, locale, "qty", { gifts: true }),
        label(letter.firstWear, align),
        list(letter.firstWearTips, align),
        cta(copy.cta, orderHref(order), true),
        signoff(copy.signoff, letter.houseName, align),
      ];
      break;
    }

    case "delivered":
      banner = emailBanner("order_delivered", locale);
      body = [
        progress(letter.progress, 3),
        para(intro, align),
        label(letter.worthKnowing, align),
        list(letter.worthKnowingNotes, align),
        cta(copy.cta, orderHref(order), false),
        signoff(copy.signoff, letter.houseName, align),
      ];
      break;

    case "cancelled":
      body = [
        para(intro, align),
        order.paymentMethod === "CARD"
          ? callout(
              letter.yourPayment,
              escapeHtml(letter.released).replace("{amount}", ltr(formatPrice(order.totalInCents))),
              escapeHtml(letter.releasedNote),
              align,
            )
          : "",
        label(letter.theOrder, align),
        itemRows(order, locale, "qty"),
        `<div style="height:18px;line-height:18px;font-size:0;">&nbsp;</div>`,
        para(copy.detail, align),
        cta(copy.cta, contactHref(locale), false),
        signoff(copy.signoff, letter.houseName, align),
      ];
      break;

    case "refunded":
      body = [
        para(intro, align),
        callout(
          letter.refunded,
          ltr(formatPrice(order.totalInCents)),
          escapeHtml(letter.refundNote),
          align,
        ),
        para(copy.detail, align),
        cta(copy.cta, orderHref(order), false),
        signoff(copy.signoff, letter.houseName, align),
      ];
      break;
  }

  const html = luxuryShell({
    locale,
    preheaderText: interpolate(copy.preheader, values),
    eyebrow: copy.eyebrow,
    headline,
    body: body.join(""),
    socials,
    logoSrc,
    topline: interpolate(letter.topline, values),
    banner,
    junkNotice: kind === "confirmation",
  });

  const ctaHref = kind === "cancelled" ? contactHref(locale) : orderHref(order);

  return {
    subject,
    html,
    text: customerOrderText(order, kind, headline, intro, ctaHref, labels),
  };
}

/**
 * The plain-text part. Not optional: a message without one scores worse with
 * spam filters, and a receipt in a junk folder is a support ticket.
 */
function customerOrderText(
  order: OrderMailRecord,
  kind: OrderMailKind,
  headline: string,
  intro: string,
  ctaHref: string,
  labels: (typeof ORDER_LABELS)[Locale],
): string {
  const locale = order.locale;
  const copy = ORDER_COPY[locale][kind];
  const letter = ORDER_LETTER_COPY[locale];
  const date = expectedDelivery(order.placedAt, locale);
  const delivery = order.shipInCents === 0 ? labels.complimentary : formatPrice(order.shipInCents);

  return [
    headline,
    "",
    intro,
    "",
    `${labels.orderNumber}: ${order.orderNumber}`,
    kind === "confirmation" || kind === "shipped"
      ? `${letter.expected}: ${date ?? letter.arrivingShortly}`
      : "",
    kind === "shipped" && order.trackingCode
      ? interpolate(letter.courierReference, { code: order.trackingCode })
      : "",
    "",
    `${labels.items}:`,
    ...order.items.map(
      (item) => `  ${item.productName} × ${item.quantity}  ${formatPrice(item.priceInCents * item.quantity)}`,
    ),
    "",
    `${labels.subtotal}: ${formatPrice(order.subtotalInCents)}`,
    `${labels.delivery}: ${delivery}`,
    `${labels.total}: ${formatPrice(order.totalInCents)}`,
    "",
    kind === "confirmation" && order.gifts.length > 0
      ? [
          `${labels.giftCards}:`,
          ...order.gifts.map(
            (card) =>
              `  ${card.recipient ? interpolate(labels.giftFor, { name: card.recipient }) + " — " : ""}${card.message ? card.message.replace(/\n/g, " / ") : labels.giftWrapOnly}`,
          ),
        ].join("\n")
      : "",
    copy.detail,
    "",
    `${copy.cta}: ${ctaHref}`,
    "",
    copy.signoff,
    letter.houseName,
    SITE_URL,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

// ── The house packing slip ────────────────────────────────────

/**
 * The picking slip, for the one person who packs the parcel. English only,
 * dense, and wide where the customer's copy is careful: full address, phone,
 * and the card text exactly as it must be written by hand.
 *
 * The subject carries what is needed to triage from the inbox list: number,
 * total, whether it is a gift, and the area.
 */
export function newOrderNotificationEmail(order: OrderMailRecord): EmailPayload {
  const paid = order.paymentStatus === "PAID";
  const method = order.paymentMethod === "CARD" ? "Card" : "Cash on delivery";
  const gifts = [...order.gifts].sort((a, b) => a.sortOrder - b.sortOrder);
  const area = [order.shipCity, order.shipState].filter(Boolean).join(", ");
  const deliverBy = expectedDelivery(order.placedAt, "en") ?? "As soon as possible";

  const cell = `padding:10px 0;border-bottom:1px solid ${T.hair};font-family:${SANS};font-size:13px;color:${T.ivory};vertical-align:top;`;
  const head = `padding:8px 0;border-bottom:1px solid ${T.line};font-family:${SANS};font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${T.muted};text-align:left;font-weight:normal;`;

  const rows = order.items
    .map(
      (item) => `
        <tr>
          <td style="${cell}">${escapeHtml(item.productName)}${(() => {
            const facts = itemFacts(order, item.productSlug, "en");
            return facts ? `<br /><span style="color:${T.muted};font-size:12px;">${escapeHtml(facts)}</span>` : "";
          })()}</td>
          <td style="${cell}color:${T.muted};">${escapeHtml(order.facts[item.productSlug]?.sku ?? "—")}</td>
          <td style="${cell}text-align:right;">${item.quantity}</td>
          <td style="${cell}text-align:right;">${escapeHtml(formatPrice(item.priceInCents * item.quantity))}</td>
        </tr>`,
    )
    .join("");

  const giftFlag =
    gifts.length > 0
      ? `<tr><td style="padding:18px 28px 0 28px;"><p style="margin:0;padding:10px 14px;background-color:#2a2213;border:1px solid #5a4620;font-family:${SANS};font-size:13px;line-height:1.6;color:#f0d48a;">&#9670; GIFT — ${gifts.length} to prepare. No prices in the parcel.</p></td></tr>`
      : "";

  const box = (key: string, valueHtml: string, wide = false) => `
        <td ${wide ? 'colspan="2"' : 'width="50%"'} valign="top" style="padding:12px 14px;background-color:${T.panel};border:1px solid ${T.line};font-family:${SANS};font-size:13px;line-height:1.6;color:${T.ivory};">
          <p style="margin:0 0 4px 0;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${T.muted};">${escapeHtml(key)}</p>${valueHtml}
        </td>`;

  const cards = gifts
    .map((card, index) => {
      const product =
        order.items.find((item) => item.productSlug === card.productSlug)?.productName ?? card.productSlug;
      const top = `<strong>Gift ${index + 1}</strong> · ${escapeHtml(product)}${card.recipient ? ` · to ${escapeHtml(card.recipient)}` : ""}`;
      if (!card.message) return `${top}<br />Wrap only — no card`;
      return `${top}<br /><em>${multiline(card.message)}</em>${card.wrapped ? "" : "<br />Card only — do not wrap"}`;
    })
    .join("<br /><br />");

  const adminHref = `${SITE_URL}/admin/orders/${encodeURIComponent(order.orderNumber)}`;

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:${T.ground};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${T.ground};">
      <tr>
        <td align="center" style="padding:28px 10px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:${T.card};border:1px solid ${T.line};">
            <tr>
              <td style="padding:18px 28px;border-bottom:1px solid ${T.line};">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                  <td style="font-family:${DISPLAY};font-size:16px;letter-spacing:0.3em;color:${T.gold};">KHEM</td>
                  <td align="right" style="font-family:${SANS};font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${paid ? "#9fb7a4" : "#d9b45a"};">${paid ? "Paid" : order.paymentStatus} · ${escapeHtml(method)}</td>
                </tr></table>
              </td>
            </tr>
            ${giftFlag}
            <tr>
              <td style="padding:16px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr><th style="${head}">Item</th><th style="${head}">SKU</th><th style="${head}text-align:right;">Qty</th><th style="${head}text-align:right;">Price</th></tr>
                  ${rows}
                  <tr><td style="${cell}">House sample</td><td style="${cell}color:${T.muted};">Packer's choice</td><td style="${cell}text-align:right;">1</td><td style="${cell}text-align:right;">0</td></tr>
                  <tr><td style="${cell}"><strong>Total</strong></td><td style="${cell}"></td><td style="${cell}"></td><td style="${cell}text-align:right;"><strong>${escapeHtml(formatPrice(order.totalInCents))}</strong></td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 28px 18px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                  <tr>${box("Customer", `${escapeHtml(order.customerName)}<br />${escapeHtml(order.customerPhone ?? "—")}<br />${escapeHtml(order.customerEmail ?? "—")}`)}${box("Deliver by", escapeHtml(deliverBy))}</tr>
                  <tr>${box("Address", addressHtml({ ...order, customerName: "", customerPhone: null }), true)}</tr>
                  ${order.note ? `<tr>${box("Customer note", multiline(order.note), true)}</tr>` : ""}
                  ${cards ? `<tr>${box("Card text — write by hand", cards, true)}</tr>` : ""}
                  <tr>${box("Language", order.locale === "ar" ? "Arabic" : "English", true)}</tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 28px 20px 28px;border-top:1px solid ${T.line};font-family:${SANS};font-size:11px;color:${T.muted};">
                Order ${escapeHtml(order.orderNumber)} · Reply to write to the customer · ${inlineLink("Open in admin →", adminHref)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `New order ${order.orderNumber}`,
    `${formatPrice(order.totalInCents)} — ${method}, ${paid ? "PAID" : order.paymentStatus}`,
    `Deliver by: ${deliverBy}`,
    "",
    ...order.items.map(
      (item) =>
        `${item.productName} x${item.quantity} — ${formatPrice(item.priceInCents * item.quantity)}${order.facts[item.productSlug]?.sku ? ` (${order.facts[item.productSlug]?.sku})` : ""}`,
    ),
    "House sample x1",
    "",
    "Deliver to:",
    order.customerName,
    order.shipLine1 ?? "",
    order.shipLine2 ?? "",
    area,
    [order.shipPostalCode, order.shipCountry].filter(Boolean).join(" "),
    "",
    order.customerEmail ?? "",
    order.customerPhone ?? "",
    order.note ? `Note: ${order.note}` : "",
    ...(gifts.length > 0
      ? [
          "",
          `GIFT — ${gifts.length} to prepare, no prices inside:`,
          ...gifts.map(
            (card, index) =>
              `Gift ${index + 1}${card.recipient ? ` to ${card.recipient}` : ""}: ${card.message ? card.message.replace(/\n/g, " / ") + (card.wrapped ? "" : " (card only — do not wrap)") : "wrap only — no card"}`,
          ),
        ]
      : []),
    "",
    adminHref,
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject: [
      `New order ${order.orderNumber}`,
      formatPrice(order.totalInCents),
      gifts.length > 0 ? "Gift" : null,
      order.shipCity?.trim() || null,
    ]
      .filter(Boolean)
      .join(" · "),
    html,
    text,
  };
}

// ── The day-after letter ──────────────────────────────────────

/**
 * The product page with its comment field already open
 * (`CommentForm` reads `comment=open` and `rating=N` on mount).
 */
function commentHref(
  slug: string,
  collectionKind: CollectionKind,
  locale: Locale,
  rating?: number,
): string {
  const path = productHref({ slug, collectionKind });
  const query = rating ? `?comment=open&rating=${rating}` : "?comment=open";
  return `${SITE_URL}${localizePath(locale, path)}${query}#comments`;
}

/**
 * The lines the customer actually wore. A line whose every unit went out as a
 * gift is left out: the buyer has not worn it, the recipient has.
 */
export function feedbackItems(order: OrderMailRecord): OrderMailRecord["items"] {
  return order.items.filter((item) => {
    const gifted = order.gifts.filter((gift) => gift.productSlug === item.productSlug).length;
    return gifted < item.quantity;
  });
}

export interface CustomerFeedbackEmailInput {
  order: OrderFeedbackRecord;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}

/**
 * A day after delivery: how is it wearing? Each bottle with its photo, a link
 * straight into its open comment field, and five stars that pre-select a
 * rating. No prices: the subject is the fragrance, not what it cost.
 *
 * The sender checks {@link feedbackItems} first and sends nothing when it is
 * empty (every bottle was a gift).
 */
export function customerFeedbackEmail({
  order,
  socials,
  logoSrc,
}: CustomerFeedbackEmailInput): EmailPayload {
  const locale = order.locale;
  const copy = FEEDBACK_COPY[locale];
  const letter = ORDER_LETTER_COPY[locale];
  const labels = ORDER_LABELS[locale];
  const align = alignFor(locale);
  const items = feedbackItems(order);

  const values = { name: firstNameOf(order), orderNumber: order.orderNumber };
  const subject =
    items.length === 1 && items[0]
      ? interpolate(FEEDBACK_SUBJECT_ONE[locale], { product: items[0].productName })
      : interpolate(copy.subject, values);
  const headline = interpolate(copy.headline, values);

  const rows = items
    .map((item) => {
      const kind = order.linkable[item.productSlug];
      const stars = kind
        ? `<p style="margin:8px 0 0 0;font-family:${SANS};font-size:16px;letter-spacing:0.12em;">${[1, 2, 3, 4, 5]
            .map(
              (n) =>
                `<a href="${escapeHtml(commentHref(item.productSlug, kind, locale, n))}" title="${n}/5" style="color:${T.gold};text-decoration:none;">&#9734;</a>`,
            )
            .join("&nbsp;")}</p>`
        : "";
      return itemRow(
        {
          name: item.productName,
          meta: [itemFacts(order, item.productSlug, locale)].filter(Boolean),
          rightHtml: kind
            ? `<a href="${escapeHtml(commentHref(item.productSlug, kind, locale))}" style="font-family:${SANS};font-size:12px;color:${T.gold};text-decoration:none;">${escapeHtml(letter.writeComment)}</a>`
            : "",
          extraHtml: stars,
          imageUrl: emailThumbnail(order.facts[item.productSlug]?.imageUrl ?? null),
        },
        align,
      );
    })
    .join("");

  const body = [
    para(copy.intro, align),
    label(labels.shareYourThoughts, align),
    rows,
    `<div style="height:18px;line-height:18px;font-size:0;">&nbsp;</div>`,
    small(copy.detail, align),
    cta(copy.cta, orderHref(order), false),
    signoff(copy.signoff, letter.houseName, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: copy.preheader,
    eyebrow: copy.eyebrow,
    headline,
    body,
    socials,
    logoSrc,
    topline: interpolate(letter.topline, values),
    banner: emailBanner("order_feedback", locale),
  });

  const text = [
    headline,
    "",
    copy.intro,
    "",
    `${labels.shareYourThoughts}:`,
    ...items.map((item) => {
      const kind = order.linkable[item.productSlug];
      return kind
        ? `  ${item.productName} — ${commentHref(item.productSlug, kind, locale)}`
        : `  ${item.productName}`;
    }),
    "",
    copy.detail,
    "",
    `${copy.cta}: ${orderHref(order)}`,
    "",
    copy.signoff,
    letter.houseName,
    SITE_URL,
  ]
    .filter((line) => line !== "")
    .join("\n");

  return { subject, html, text };
}

// ── Payment not completed (0114) ─────────────────────────────

export interface CustomerPaymentReminderEmailInput {
  order: OrderMailRecord;
  /**
   * The signed `/cart?restore=…` link, or `null` when no
   * `ORDER_RESTORE_SECRET` is configured — then the button opens the bag.
   */
  restoreHref: string | null;
  socials: readonly SocialProfile[];
  logoSrc?: string;
}

/**
 * The letter to a customer whose card payment never arrived. Quiet: no photo,
 * no progress line. "Nothing has been charged" comes first, then what they
 * chose, then one button.
 */
export function customerPaymentReminderEmail({
  order,
  restoreHref,
  socials,
  logoSrc,
}: CustomerPaymentReminderEmailInput): EmailPayload {
  const locale = order.locale;
  const copy = PAYMENT_REMINDER_COPY[locale];
  const letter = ORDER_LETTER_COPY[locale];
  const align = alignFor(locale);

  const values = { name: firstNameOf(order), orderNumber: order.orderNumber };
  const headline = interpolate(copy.headline, values);
  const intro = interpolate(copy.intro, values);
  const preheader = interpolate(copy.preheader, values);
  const href = restoreHref ?? `${SITE_URL}${localizePath(locale, "/cart")}`;

  const body = [
    para(intro, align),
    label(letter.yourSelection, align),
    itemRows(order, locale, "price"),
    orderTotals(order, locale),
    `<div style="height:14px;line-height:14px;font-size:0;">&nbsp;</div>`,
    para(copy.detail, align),
    cta(copy.cta, href, true, escapeHtml(copy.cash)),
    signoff(copy.signoff, letter.houseName, align),
  ].join("");

  const html = luxuryShell({
    locale,
    preheaderText: preheader,
    eyebrow: copy.eyebrow,
    headline,
    body,
    socials,
    logoSrc,
    topline: interpolate(letter.topline, values),
  });

  const labels = ORDER_LABELS[locale];

  const text = [
    headline,
    "",
    intro,
    "",
    `${labels.items}:`,
    ...order.items.map((item) => `  ${item.productName} × ${item.quantity}`),
    `${labels.total}: ${formatPrice(order.totalInCents)}`,
    "",
    copy.detail,
    `${copy.cta}: ${href}`,
    "",
    copy.cash,
    "",
    copy.signoff,
    letter.houseName,
    SITE_URL,
  ].join("\n");

  return { subject: copy.subject, html, text };
}
