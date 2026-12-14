/**
 * Checkout write validation.
 *
 * The boundary. `src/actions/checkout.ts` is a public HTTP endpoint like every
 * Server Action, and this file is what actually decides what reaches
 * `place_order()`. The form checks the same rules first only so a visitor sees
 * the mistake before losing the round trip.
 *
 * ## Why the messages are keys, not sentences
 *
 * `src/schemas/orders.ts` — the dashboard's twin of this file — writes English
 * prose into its messages, and says why: the desk is English by construction
 * and has exactly one reader. The storefront has neither property. So every
 * message here is a **key under `dict.checkout.errors`**, resolved by the
 * client in the visitor's own language. A key that has no translation is a
 * compile error on the dictionary side, which is the point.
 *
 * ## What is deliberately absent
 *
 * No price, no subtotal, no total, no shipping. The browser posts product ids
 * and quantities; every figure is derived server-side from the catalog. A
 * schema that accepted a total would be a schema that lets somebody pay one
 * pound for a bottle, and no amount of validation downstream can undo that.
 */

import { z } from "zod";

import { MAX_QUANTITY_PER_LINE } from "@/src/lib/cart";
import {
  MAX_GIFT_CARDS,
  cleanGift,
  isValidGiftText,
} from "@/src/lib/gift";
import { isEgypt } from "@/src/lib/shipping";
import { LOCALES } from "@/src/lib/i18n/config";

/**
 * A cart line as it crosses the wire.
 *
 * `productId` is the uuid the catalog projection carries and the browser
 * stores; it is checked for shape here and for existence in the action, which
 * is the only place that can answer the question.
 */
const checkoutItemSchema = z.object({
  productId: z.string().trim().min(1, "items").max(64, "items"),
  quantity: z.coerce
    .number({ error: "quantity" })
    .int("quantity")
    .min(1, "quantity")
    .max(MAX_QUANTITY_PER_LINE, "quantity"),
});

/**
 * A gift card as it crosses the wire (src/lib/gift.ts). Cleaned here, then
 * judged on the cleaned text — the limits count what the atelier will write.
 * `place_order()` applies the same limits again (0101).
 */
const checkoutGiftSchema = z
  .object({
    productId: z.string().trim().min(1, "gifts").max(64, "gifts"),
    recipient: z.string().max(400, "gifts").default(""),
    // Empty is a wrapped gift with no card (0102).
    message: z.string().max(2000, "gifts").default(""),
  })
  .transform(({ productId, ...text }) => ({ productId, ...cleanGift(text) }))
  .refine((card) => isValidGiftText(card.message, card.recipient), "gifts");

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "name").max(120, "nameLong"),

  // Required, unlike the dashboard's optional field. A walk-in can leave
  // without giving an address; somebody buying online cannot be sent a receipt,
  // a confirmation, or a shipping notice without one, and all three are
  // promised on the page.
  customerEmail: z.email("email").max(200, "email"),

  // Also required, and for a blunter reason: a courier in Cairo phones ahead.
  // An address with no number is a parcel that comes back.
  customerPhone: z.string().trim().min(7, "phone").max(40, "phone"),

  paymentMethod: z.enum(["CARD", "CASH"], { error: "paymentMethod" }),

  /*
   * A Discovery Credit to spend, or nothing.
   *
   * An **id only** — never an amount, never an owner, never a verdict on
   * whether it may be used. Everything that decides those is read from the
   * database inside `place_order()`, under a row lock, in the same transaction
   * that writes the order. See `supabase/sql/0027_credit_redemption.sql`.
   *
   * Shape-checked here and nothing more: an id that does not exist, belongs to
   * somebody else, or has already been spent is refused there, because that is
   * the only place the answer cannot go stale between the check and the write.
   */
  creditId: z.string().trim().max(64, "credit").default(""),

  /*
   * A discount code, or nothing.
   *
   * A **string only** — never a percentage, an amount, or a verdict. What it is
   * worth and whether it applies at all are decided by `resolve_discount()`
   * inside the order transaction, which is what `supabase/AGENTS.md` §12's
   * "never calculate final order prices on the client" actually requires.
   *
   * Shape-checked here and nothing more. Uppercasing happens in SQL, so the
   * customer may type it however they like.
   */
  discountCode: z.string().trim().max(40, "discount").default(""),

  /*
   * KHEM Points to redeem, or zero.
   *
   * A **count**, never an amount. What those points are worth is decided by
   * `resolve_points_redemption()` from `"BenefitSetting"`, against a balance
   * read under an advisory lock inside `place_order()` — the same reasoning as
   * the credit id above, and the reason the browser is never told a conversion
   * rate it could arithmetic its way around.
   *
   * The ceiling is a sanity bound rather than a policy: the real caps are the
   * customer's balance, the house's per-order maximum, and what is left of the
   * merchandise after every other benefit.
   */
  pointsToRedeem: z.coerce
    .number({ error: "points" })
    .int("points")
    .min(0, "points")
    .max(10_000_000, "points")
    .default(0),

  // Validated rather than trusted: it decides which language every future email
  // about this order is written in, and it arrives from the client.
  locale: z.enum(LOCALES, { error: "locale" }),

  line1: z.string().trim().min(4, "line1").max(200, "line1Long"),
  line2: z.string().trim().max(200, "line2Long").default(""),
  city: z.string().trim().min(2, "city").max(80, "cityLong"),
  // Governorate in Egypt, state or province elsewhere.
    state: z.string().trim().max(80, "stateLong").default(""),
  // Optional on purpose. Egyptian addresses frequently carry no postal code,
  // and demanding one is how a checkout loses a domestic sale.
  postalCode: z.string().trim().max(20, "postalCodeLong").default(""),
  /*
   * Egypt, and only Egypt. The house delivers nowhere else, and a checkout that
   * takes the money first and discovers the address on a picking slip has
   * already failed the customer. `isEgypt` is a small allowlist rather than a
   * country parser — see `src/lib/shipping.ts` for why generosity here would be
   * a hole rather than a kindness.
   */
  country: z
    .string()
    .trim()
    .min(2, "country")
    .max(80, "countryLong")
    .refine(isEgypt, "outsideEgypt"),

  /** Delivery instructions from the customer. Distinct from the desk's `note`. */
  note: z.string().trim().max(500, "noteLong").default(""),

  /*
   * "Save this address to my profile". A boolean and nothing else: no address
   * id, no owner. `placeCustomerOrder` acts on it only for a session, only after
   * the order is written, and through `saveAddress()`, which takes the owner
   * from the session again. A guest who sends `true` changes nothing.
   */
  saveAddress: z.boolean({ error: "saveAddress" }).default(false),

  items: z
    .array(checkoutItemSchema)
    .min(1, "emptyCart")
    .max(50, "tooManyLines")
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      "duplicateLines",
    ),

  /*
   * Hand-written cards riding on bottles in `items` (prompts/gift-wrap-message.md).
   * Complimentary: nothing here changes a price. Both payment methods stay open.
   */
  gifts: z.array(checkoutGiftSchema).max(MAX_GIFT_CARDS, "gifts").default([]),
}).superRefine((order, context) => {
  // Every card names a bottle in this bag, and no product carries more cards
  // than bottles. Repeated in `place_order()`, which is the authority.
  const quantities = new Map(order.items.map((item) => [item.productId, item.quantity]));
  const used = new Map<string, number>();
  for (const card of order.gifts) {
    const count = (used.get(card.productId) ?? 0) + 1;
    used.set(card.productId, count);
    if (count > (quantities.get(card.productId) ?? 0)) {
      context.addIssue({ code: "custom", message: "gifts", path: ["gifts"] });
      return;
    }
  }
});

/**
 * Checking a code before paying.
 *
 * The same `items` shape as the order above, and for the same reason: the bag is
 * described by identity, never by price. What is *absent* is the whole point —
 * no subtotal, no amount, no verdict. `resolve_discount()` prices the bag from
 * `"Product"` rows and decides everything else.
 *
 * `customerEmail` is here because the grant gate keys on the address the order
 * will carry. It is optional: a guest early in the form has not typed one yet,
 * and a grant-gated code simply refuses until they do.
 */
export const discountPreviewSchema = z.object({
  code: z.string().trim().min(1, "discount").max(40, "discount"),
  // Not `z.email()`: a half-typed address should produce a refusal from the
  // grant gate, not a validation error on a field the customer is not editing.
  customerEmail: z.string().trim().max(200, "email").default(""),
  items: z
    .array(checkoutItemSchema)
    .min(1, "emptyCart")
    .max(50, "tooManyLines"),
});

export type DiscountPreviewInput = z.input<typeof discountPreviewSchema>;

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

/**
 * First error per field, keyed by field name.
 *
 * Same helper shape as `fieldErrorsFrom` in `src/actions/admin/shared.ts`, kept
 * separate because that one is imported by modules behind `requireAdmin()` and
 * this one is not. The values are dictionary keys; the client resolves them.
 */
export function checkoutFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
}
