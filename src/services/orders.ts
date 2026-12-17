import "server-only";

/**
 * Order reads for the **storefront** — the checkout path and the confirmation
 * page.
 *
 * Distinct from `src/services/admin/orders.ts`, which reads the same table for
 * the desk, and from `src/services/account.ts`, which reads it for a signed-in
 * customer. Three readers, three projections, and the differences between them
 * are the access control:
 *
 *  - the desk sees everything, behind `requireAdmin()`;
 *  - the portal sees a customer's own orders, filtered on `clerkUserId` from a
 *    verified session;
 *  - **this file sees almost nothing**, because its one caller is reachable by
 *    anybody holding an order number, and order numbers are sequential.
 *
 * All three use the secret key, because `supabase/sql/0015_orders.sql` grants
 * the public roles nothing at all on `"Order"`.
 */

import { hasDetailPage } from "@/src/lib/routes";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import { promotionalPricesBySlug } from "@/src/services/marketing";
import { toDetailPageTarget } from "@/src/schemas/db/catalog";
import {
  orderGiftRowSchema,
  orderStatusSchema,
  parseList,
  toOrderGiftCards,
} from "@/src/schemas/db/orders";
import type { CollectionKind } from "@/src/types/catalog";
import type { OrderConfirmation } from "@/src/types/checkout";
import { z } from "zod";

function logFailure(query: string, message: string): void {
  console.error(`[orders] ${query} failed: ${message}`);
}

/**
 * Mask an address down to something a person recognises and a scraper cannot use.
 *
 * `mohamed@outlook.com` → `m•••@outlook.com`. The purpose is one line on the
 * confirmation page — "a confirmation is on its way to m•••@outlook.com" —
 * which reassures the buyer they typed it correctly without printing a live
 * address on a page anyone can reach by guessing the number above it.
 */
function maskEmail(email: string | null): string | null {
  if (email === null) return null;

  const at = email.lastIndexOf("@");
  if (at < 1) return null;

  return `${email.slice(0, 1)}•••${email.slice(at)}`;
}

// ── Confirmation ──────────────────────────────────────────────

const confirmationRowSchema = z.object({
  orderNumber: z.string(),
  status: orderStatusSchema,
  paymentMethod: z.enum(["CARD", "CASH"]),
  paymentStatus: z.enum(["UNPAID", "PAID", "FAILED", "REFUNDED"]),
  placedAt: z.string(),
  subtotalInCents: z.number(),
  shipInCents: z.number(),
  totalInCents: z.number(),
  customerEmail: z.string().nullable().default(null),
  items: z
    .array(z.object({ productName: z.string(), quantity: z.number() }))
    .default([]),
  // Counted, never read: this page is reachable by order number, so the card
  // text stays in the email and the account (0101).
  gifts: z.array(z.object({ id: z.string() })).default([]).catch([]),
});

/**
 * One order, as `/checkout/confirmed` prints it.
 *
 * ## The column list is the security boundary
 *
 * `KHEM-2026-1043` is one keystroke from `KHEM-2026-1042`, so this must be
 * treated as a public read no matter who is signed in. Which means the answer
 * to "what can somebody learn by enumerating order numbers?" has to be
 * *nothing worth having*: no address, no phone, no name, no `note`, and an
 * email that is masked before it leaves this function.
 *
 * What remains — a status, a total, and a list of product names — is what the
 * buyer needs to see and what an enumerator gains nothing from. Do not widen
 * this list. If the confirmation page ever needs the delivery address, the
 * right move is to require a session and read through
 * `src/services/account.ts`, not to add a column here.
 */
export async function getOrderForConfirmation(
  orderNumber: string,
): Promise<OrderConfirmation | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Order")
    .select(
      "orderNumber, status, paymentMethod, paymentStatus, placedAt, subtotalInCents, " +
        "shipInCents, totalInCents, customerEmail, " +
        "items:OrderItem(productName, quantity), gifts:OrderGift(id)",
    )
    .eq("orderNumber", orderNumber)
    .maybeSingle();

  if (error) {
    logFailure("getOrderForConfirmation", error.message);
    return null;
  }

  const parsed = confirmationRowSchema.safeParse(data);
  if (!parsed.success) return null;

  const { items, customerEmail, gifts, ...order } = parsed.data;

  return {
    ...order,
    maskedEmail: maskEmail(customerEmail),
    lines: items,
    giftCount: gifts.length,
  };
}

// ── Cart resolution ───────────────────────────────────────────

/** One resolved line: what `place_order()` takes, plus the price to add up. */
export interface ResolvedCartLine {
  productId: string;
  slug: string;
  name: string;
  quantity: number;
  priceInCents: number;
}

export type CartResolution =
  | { ok: true; lines: readonly ResolvedCartLine[]; subtotalInCents: number }
  | { ok: false; reason: "unavailable" | "missing"; productName?: string };

const cartProductRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  priceInCents: z.number(),
  isArchived: z.boolean(),
});

/**
 * Turn the browser's `{ productId, quantity }` pairs into priced lines.
 *
 * The cart stores ids because that is all `src/providers/cart-provider.tsx`
 * ever persists — no names, no prices, deliberately. So the ids have to become
 * slugs somewhere, and it happens here, from the database, in one query.
 *
 * ## What this is and is not authoritative for
 *
 * The **slugs** are authoritative: `place_order()` takes slugs and nothing
 * else can supply them. The **subtotal** is not — it exists only so the caller
 * can compute a shipping fee, which `place_order()` takes as an input and
 * cannot derive. The order's real subtotal is recomputed inside that function
 * from rows it has locked, so a price that changes between this read and that
 * write moves the total and does not corrupt it.
 *
 * An id with no row, or an archived product, is a refusal rather than a silent
 * drop. Quietly removing a line and charging for the rest means somebody pays
 * for an order they did not place.
 */
export async function resolveCartToLines(
  items: readonly { productId: string; quantity: number }[],
): Promise<CartResolution> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false, reason: "unavailable" };

  const ids = items.map((item) => item.productId);

  const { data, error } = await supabase
    .from("Product")
    .select("id, slug, name, priceInCents, isArchived")
    .in("id", ids);

  if (error) {
    logFailure("resolveCartToLines", error.message);
    return { ok: false, reason: "unavailable" };
  }

  /*
   * The campaigns in force, as one query keyed by slug. Read through the
   * **secret** client like everything else in this function: it is pricing a
   * bag on the way to an order, not rendering a page.
   */
  const promotions = await promotionalPricesBySlug();

  const products = new Map(
    parseList(data, (row) => {
      const parsed = cartProductRowSchema.safeParse(row);
      return parsed.success ? parsed.data : null;
    }).map((product) => [product.id, product]),
  );

  const lines: ResolvedCartLine[] = [];

  for (const item of items) {
    const product = products.get(item.productId);

    // A forged id, a deleted product, or a bag left open across a catalog
    // change. The visitor is told the bag no longer matches the catalog rather
    // than being charged for what is left of it.
    if (!product) return { ok: false, reason: "missing" };

    // Archived is refused here as well as inside `place_order()`. The database
    // check is the one that counts; this one exists so the visitor gets the
    // product's name in the message instead of a generic failure.
    if (product.isArchived) {
      return { ok: false, reason: "missing", productName: product.name };
    }

    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      quantity: item.quantity,
      /*
       * The promoted price where a campaign is running. This subtotal decides
       * the **delivery fee** and nothing else — `place_order()` re-derives the
       * merchandise total from the same view under a row lock — but it has to
       * use the same figure, or a bag that crosses the free-delivery threshold
       * on promoted prices would be charged for delivery anyway.
       */
      priceInCents: promotions.get(product.slug) ?? product.priceInCents,
    });
  }

  const subtotalInCents = lines.reduce(
    (sum, line) => sum + line.priceInCents * line.quantity,
    0,
  );

  return { ok: true, lines, subtotalInCents };
}

// ── Mail payload ──────────────────────────────────────────────

const mailRowSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  customerName: z.string(),
  customerEmail: z.string().nullable().default(null),
  customerPhone: z.string().nullable().default(null),
  /*
   * Never printed in a letter — only branched on. It is what decides whether
   * "Track Your Order" can point at the customer portal at all: an order placed
   * without a session belongs to no account and would land a guest on a
   * sign-in wall. See `customerOrderEmail` in `src/lib/email/order-templates.ts`.
   */
  clerkUserId: z.string().nullable().default(null),
  status: orderStatusSchema,
  paymentMethod: z.enum(["CARD", "CASH"]),
  paymentStatus: z.enum(["UNPAID", "PAID", "FAILED", "REFUNDED"]),
  locale: z.enum(["en", "ar"]).catch("en"),
  subtotalInCents: z.number(),
  shipInCents: z.number(),
  totalInCents: z.number(),
  trackingCode: z.string().nullable().default(null),
  shipLine1: z.string().nullable().default(null),
  shipLine2: z.string().nullable().default(null),
  shipCity: z.string().nullable().default(null),
  shipState: z.string().nullable().default(null),
  shipPostalCode: z.string().nullable().default(null),
  shipCountry: z.string().nullable().default(null),
  note: z.string().nullable().default(null),
  placedAt: z.string(),
  items: z
    .array(
      z.object({
        productName: z.string(),
        quantity: z.number(),
        priceInCents: z.number(),
        /*
         * Carried for one reason: the feedback letter links each line to that
         * product's comment area. Selected on every mail read rather than only
         * that one, because it is a column on a row already being fetched and
         * two projections of the same table that differ by one string is a
         * drift waiting to happen.
         */
        productSlug: z.string(),
      }),
    )
    .default([]),
  /** Hand-written cards (0101). `.catch([])`: a bad card never costs the letter. */
  gifts: z.array(orderGiftRowSchema).default([]).catch([]),
});

/**
 * What the redesigned letters print beside each bottle (prompts/email-redesign.md,
 * decision 6): its photo, collection, what it is, its size, and its SKU for the
 * house slip. Public catalogue data, read at send time.
 */
export interface OrderItemFacts {
  imageUrl: string | null;
  collection: { en: string; ar: string | null } | null;
  concentration: string | null;
  productType: string | null;
  volumeMl: number | null;
  sku: string | null;
}

/** Everything the email templates need, in one shape. */
export type OrderMailRecord = z.infer<typeof mailRowSchema> & {
  /** By `productSlug`. A missing entry means: print the line with its snapshot name only. */
  facts: Readonly<Record<string, OrderItemFacts>>;
};

const itemFactsRowSchema = z.object({
  slug: z.string(),
  sku: z.string().nullable().catch(null),
  concentration: z.string().nullable().catch(null),
  productType: z.string().nullable().catch(null),
  volumeMl: z.number().nullable().catch(null),
  collection: z
    .object({ name: z.string(), name_ar: z.string().nullable().catch(null) })
    .nullable()
    .catch(null),
});

/**
 * Photos and facts for an order's slugs. Two reads, never fatal: a letter whose
 * facts could not be read is still a letter, printed with the snapshot names.
 */
async function itemFactsFor(
  slugs: readonly string[],
): Promise<Record<string, OrderItemFacts>> {
  const supabase = getSupabaseAdmin();
  if (!supabase || slugs.length === 0) return {};

  const unique = [...new Set(slugs)];

  const [products, images] = await Promise.all([
    supabase
      .from("Product")
      .select('slug, sku, concentration, "productType", "volumeMl", collection:Collection(name, name_ar)')
      .in("slug", unique),
    supabase
      .from("ProductImage")
      .select("productSlug, url")
      .in("productSlug", unique)
      .eq("isPrimary", true),
  ]);

  if (products.error) logFailure("itemFactsFor products", products.error.message);
  if (images.error) logFailure("itemFactsFor images", images.error.message);

  const photo = new Map<string, string>();
  for (const row of Array.isArray(images.data) ? images.data : []) {
    const parsed = z.object({ productSlug: z.string(), url: z.string() }).safeParse(row);
    if (parsed.success) photo.set(parsed.data.productSlug, parsed.data.url);
  }

  const facts: Record<string, OrderItemFacts> = {};
  for (const row of Array.isArray(products.data) ? products.data : []) {
    const parsed = itemFactsRowSchema.safeParse(row);
    if (!parsed.success) continue;
    const product = parsed.data;
    facts[product.slug] = {
      imageUrl: photo.get(product.slug) ?? null,
      collection: product.collection
        ? { en: product.collection.name, ar: product.collection.name_ar }
        : null,
      concentration: product.concentration,
      productType: product.productType,
      volumeMl: product.volumeMl,
      sku: product.sku,
    };
  }
  return facts;
}

/**
 * The order, as an email needs it.
 *
 * Wide where the confirmation projection is narrow — this one carries the
 * address and the phone number, because the house notification *is* the
 * picking slip and a courier cannot deliver to a masked email.
 *
 * That width is safe for one reason only: the two callers are
 * `src/actions/checkout.ts` and `src/actions/admin/orders.ts`, and neither
 * renders this into a page. It goes to a mail template addressed to the
 * customer themselves or to the house inbox. **Do not call this from a page.**
 */
export async function getOrderForMail(
  orderId: string,
): Promise<OrderMailRecord | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Order")
    .select(
      "id, orderNumber, customerName, customerEmail, customerPhone, clerkUserId, status, " +
        "paymentMethod, paymentStatus, locale, subtotalInCents, shipInCents, " +
        "totalInCents, trackingCode, shipLine1, shipLine2, shipCity, shipState, " +
        "shipPostalCode, shipCountry, note, placedAt, " +
        "items:OrderItem(productName, quantity, priceInCents, productSlug), " +
        "gifts:OrderGift(productSlug, recipient, message, wrapped, sortOrder)",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    logFailure("getOrderForMail", error.message);
    return null;
  }

  const parsed = mailRowSchema.safeParse(data);
  if (!parsed.success) return null;

  const facts = await itemFactsFor(parsed.data.items.map((item) => item.productSlug));
  return { ...parsed.data, facts };
}

/** The same record, found by the number the desk and the webhook hold. */
export async function getOrderForMailByNumber(
  orderNumber: string,
): Promise<OrderMailRecord | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Order")
    .select("id")
    .eq("orderNumber", orderNumber)
    .maybeSingle();

  if (error || !data || typeof data.id !== "string") {
    if (error) logFailure("getOrderForMailByNumber", error.message);
    return null;
  }

  return getOrderForMail(data.id);
}

// ── Feedback ──────────────────────────────────────────────────

/**
 * The order as the feedback letter needs it: the mail record, plus the answer
 * to "which of these lines can be linked to a page?".
 *
 * `"OrderItem"` stores a slug and a name, not a route. Two of the five
 * `CollectionKind`s — DISCOVERY and GIFT — have no detail page at all, and a
 * product may have been archived or deleted in the day since it was delivered.
 * Both cases must degrade to plain text rather than to a link that 404s, so the
 * map holds *only* the slugs that resolve, and the template treats an absence
 * as "print the name".
 */
export interface OrderFeedbackRecord extends OrderMailRecord {
  linkable: Readonly<Record<string, CollectionKind>>;
}

/**
 * Orders delivered long enough ago to be worth asking about.
 *
 * The selection is `orders_awaiting_feedback()` — one call, decided inside
 * Postgres against `"OrderStatusEvent"`, for the same reason
 * `expire_unpaid_orders()` exists: a reader that fetched candidates, decided in
 * TypeScript, and wrote back would leave a gap two runs could both walk
 * through. See `supabase/sql/0022_order_feedback.sql`.
 *
 * Returns ids only. Nothing about who the order belongs to leaves this call.
 */
export async function listOrdersAwaitingFeedback(
  olderThanHours: number,
  maxRows: number,
): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("orders_awaiting_feedback", {
    older_than_hours: olderThanHours,
    max_rows: maxRows,
  });

  if (error) {
    logFailure("listOrdersAwaitingFeedback", error.message);
    return [];
  }

  const parsed = z.array(z.string()).safeParse(data);
  return parsed.success ? parsed.data : [];
}

/**
 * Stamp `"feedbackRequestedAt"`, and say whether this call is the one that did.
 *
 * `false` means somebody else got there first — a second cron instance, a
 * manual re-run — and the caller must not send. The claim is made **before**
 * the letter goes out: a customer who receives no letter is a missed
 * opportunity, and one who receives the same letter twice is a nuisance, and
 * between those two the choice is not close.
 */
export async function markFeedbackRequested(orderId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { data, error } = await supabase.rpc("mark_feedback_requested", {
    order_id: orderId,
  });

  if (error) {
    logFailure("markFeedbackRequested", error.message);
    return false;
  }

  return data === true;
}

/**
 * The mail record, widened with the link targets for its lines.
 *
 * A second query rather than a nested embed: the join runs from
 * `"OrderItem"."productSlug"` through `"Product"` to `"Collection"."kind"`, and
 * asking PostgREST to walk two relationships to fetch one enum per line is both
 * slower and more fragile than one `in (…)` over the handful of slugs an order
 * actually holds.
 *
 * Archived and soft-deleted products are excluded here, exactly as
 * `getDetailPageTarget()` excludes them: a page that no longer exists is not a
 * page to invite somebody onto.
 */
export async function getOrderForFeedback(
  orderId: string,
): Promise<OrderFeedbackRecord | null> {
  const order = await getOrderForMail(orderId);
  if (!order) return null;

  const supabase = getSupabaseAdmin();
  if (!supabase) return { ...order, linkable: {} };

  const slugs = [...new Set(order.items.map((item) => item.productSlug))];
  if (slugs.length === 0) return { ...order, linkable: {} };

  const { data, error } = await supabase
    .from("Product")
    .select("slug, collection:Collection!inner(kind)")
    .in("slug", slugs)
    .eq("isArchived", false)
    .is("deletedAt", null);

  if (error) {
    // A letter with unlinked names is still a letter worth sending.
    logFailure("getOrderForFeedback", error.message);
    return { ...order, linkable: {} };
  }

  const linkable: Record<string, CollectionKind> = {};

  for (const row of Array.isArray(data) ? data : []) {
    const target = toDetailPageTarget(row);
    if (target && hasDetailPage(target)) {
      linkable[target.slug] = target.collectionKind;
    }
  }

  return { ...order, linkable };
}

// ── Payment not completed (0114) ──────────────────────────────

/**
 * Card orders the house cancelled because the payment never arrived, not yet
 * written to. The selection is `orders_awaiting_payment_reminder()`, decided in
 * Postgres for the reason the feedback list is: a reader that decided here
 * would leave a gap two runs could walk through together.
 *
 * Ids only.
 */
export async function listOrdersAwaitingPaymentReminder(
  withinHours: number,
  maxRows: number,
): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("orders_awaiting_payment_reminder", {
    within_hours: withinHours,
    max_rows: maxRows,
  });

  if (error) {
    logFailure("listOrdersAwaitingPaymentReminder", error.message);
    return [];
  }

  const parsed = z.array(z.string()).safeParse(data);
  return parsed.success ? parsed.data : [];
}

/**
 * Stamp `"paymentReminderSentAt"`, and say whether this call is the one that
 * did. Claimed **before** the send, as {@link markFeedbackRequested} is.
 */
export async function markPaymentReminderSent(orderId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { data, error } = await supabase.rpc("mark_payment_reminder_sent", {
    order_id: orderId,
  });

  if (error) {
    logFailure("markPaymentReminderSent", error.message);
    return false;
  }

  return data === true;
}

// ── Restoring an unpaid order to the bag ──────────────────────

export interface RestorableOrder {
  /** `false` once the order has been paid — there is nothing left to restore. */
  restorable: boolean;
  lines: { productId: string; quantity: number; maxQuantity: number }[];
  gifts: { productId: string; recipient: string; message: string }[];
  /** Units that could not come back: archived, deleted or sold out. */
  dropped: number;
}

const restoreOrderRowSchema = z.object({
  paymentStatus: z.enum(["UNPAID", "PAID", "FAILED", "REFUNDED"]),
  items: z.array(z.object({ productSlug: z.string(), quantity: z.number() })).default([]),
  gifts: z.array(orderGiftRowSchema).default([]).catch([]),
});

const restoreProductRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  inventory: z.number(),
});

/**
 * What a signed restore link puts back in the bag.
 *
 * The caller has already checked the link's signature; this only reads. Lines
 * are mapped from the order's slugs to today's product ids, against today's
 * stock, so a restored bag never holds more than can be sold. A bottle that can
 * no longer be bought is counted in `dropped` rather than silently vanishing.
 *
 * Gift cards come back with the bottle they rode on, unless that bottle did not.
 * A wrap-only gift (no card text) comes back as a plain bottle: the bag's gift
 * cards carry text by definition, and the wrapping is offered again at checkout.
 */
export async function getRestorableOrder(
  orderNumber: string,
): Promise<RestorableOrder | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Order")
    .select(
      "paymentStatus, items:OrderItem(productSlug, quantity), " +
        "gifts:OrderGift(productSlug, recipient, message, wrapped, sortOrder)",
    )
    .eq("orderNumber", orderNumber)
    .maybeSingle();

  if (error) {
    logFailure("getRestorableOrder", error.message);
    return null;
  }

  const order = restoreOrderRowSchema.safeParse(data);
  if (!order.success) return null;

  if (order.data.paymentStatus !== "UNPAID") {
    return { restorable: false, lines: [], gifts: [], dropped: 0 };
  }

  const slugs = [...new Set(order.data.items.map((item) => item.productSlug))];
  if (slugs.length === 0) return { restorable: true, lines: [], gifts: [], dropped: 0 };

  const { data: products, error: productError } = await supabase
    .from("Product")
    .select("id, slug, inventory")
    .in("slug", slugs)
    .eq("isArchived", false)
    .is("deletedAt", null);

  if (productError) {
    logFailure("getRestorableOrder products", productError.message);
    return null;
  }

  const bySlug = new Map(
    parseList(products, (row) => {
      const parsed = restoreProductRowSchema.safeParse(row);
      return parsed.success ? parsed.data : null;
    }).map((product) => [product.slug, product]),
  );

  const lines: RestorableOrder["lines"] = [];
  let dropped = 0;

  for (const item of order.data.items) {
    const product = bySlug.get(item.productSlug);
    const available = product ? Math.max(0, product.inventory) : 0;
    const quantity = Math.min(item.quantity, available);

    dropped += item.quantity - quantity;
    if (!product || quantity === 0) continue;

    lines.push({ productId: product.id, quantity, maxQuantity: available });
  }

  const room = new Map(lines.map((line) => [line.productId, line.quantity]));
  const gifts: RestorableOrder["gifts"] = [];

  for (const gift of toOrderGiftCards(order.data.gifts)) {
    const product = bySlug.get(gift.productSlug);
    const message = gift.message?.trim() ?? "";
    if (!product || message.length === 0) continue;

    const left = room.get(product.id) ?? 0;
    if (left === 0) continue;
    room.set(product.id, left - 1);

    gifts.push({ productId: product.id, recipient: gift.recipient ?? "", message });
  }

  return { restorable: true, lines, gifts, dropped };
}
