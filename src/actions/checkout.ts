"use server";

/**
 * Placing an order from the storefront.
 *
 * ## The rule this file inherits
 *
 * An order and the stock it consumes are **one event**. `src/actions/admin/orders.ts`
 * states it for the desk and it holds here without exception: nothing in this
 * module reads an inventory count, decides, and writes it back. Every order is
 * created by `place_order()` in `supabase/sql/0016_checkout.sql`, which takes
 * the row locks and does both halves in one transaction.
 *
 * ## Where the money comes from
 *
 * Not from the request. The browser posts `{ productId, quantity }` pairs —
 * that is literally all `src/providers/cart-provider.tsx` persists — and every
 * figure is derived server-side:
 *
 *   line prices  → `place_order()`, from `"Product"` rows it has locked
 *   subtotal     → `place_order()`, summed from those same rows
 *   delivery     → `shippingInCents()` here, from a subtotal read a moment
 *                  earlier; it is the one number the SQL function cannot
 *                  derive, so it is passed in
 *   total        → `place_order()`, subtotal + delivery
 *
 * The display currency never enters any of this. An order settles in Egyptian
 * pounds, and `src/lib/currency.ts` says outright that a converted figure must
 * never become a pricing input.
 *
 * ## Card versus cash
 *
 * Both create the order here. They differ in what state it lands in:
 *
 *   CASH → PROCESSING and UNPAID until the courier collects. Nothing is being
 *          waited for, so both emails go out now; the desk moves it to
 *          PROCESSING when it actually starts preparing the parcel.
 *   CARD → PROCESSING and UNPAID, stock already reserved. **No customer email
 *          yet** — an unpaid order is not a confirmed one. The client then asks
 *          `startOnlinePayment` (`src/lib/paymob/start.ts`) for Paymob's hosted checkout, and the
 *          callback (`/api/webhooks/paymob`) marks it paid and sends the mail
 *          once Paymob says the money moved. Paying
 *          does not advance the status either: see
 *          `supabase/sql/0017_order_events.sql`.
 *
 * The cost of reserving stock before payment is abandoned baskets holding
 * bottles, and this module pays most of it itself — see {@link sweepStaleHolds}.
 * `/api/cron/sweep-unpaid-orders` is the backstop.
 *
 * ## Logging
 *
 * Order number, method, and provider errors. **Never** the name, email, phone,
 * address, or note. These rows hold a street address now, which makes the rule
 * stricter than it was, not looser.
 */

import { after } from "next/server";

import { sameAddress } from "@/src/lib/address-match";
import { getUserId } from "@/src/lib/auth";
import { shippingInCents } from "@/src/lib/cart";
import { clientKey, isRateLimited } from "@/src/lib/email/rate-limit";
import { announceOrder } from "@/src/lib/email/send-order-mail";
import { SHIPPING_COUNTRY } from "@/src/lib/shipping";
import { getAdminActor } from "@/src/lib/admin/auth";
import { canPayOnline, canPayTestOrderOnline, paymentRail } from "@/src/lib/paymob/server";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import { discountRefusalCodeSchema } from "@/src/schemas/db/discount-preview";
import {
  checkoutFieldErrors,
  checkoutSchema,
  type CheckoutData,
} from "@/src/schemas/checkout";
import { getAddressesForUser, rememberCheckoutPhone } from "@/src/services/account";
import { isValidPhone, normalisePhone } from "@/src/schemas/profile";
import { getDeliveryTerms } from "@/src/services/delivery";
import { getTestMode } from "@/src/services/settings";
import { getOrderForMailByNumber, resolveCartToLines } from "@/src/services/orders";
import type { CheckoutFormInput, CheckoutResult } from "@/src/types/checkout";
import type { DiscountRefusalCode } from "@/src/types/discount";

import { saveAddress } from "./addresses";
import { revalidateProductsBySlug } from "./admin/shared";

/**
 * Eight attempts per ten minutes per client.
 *
 * Higher than the contact form's three, because the thing being protected is
 * different. There, the scarce resource is the attention of whoever opens the
 * mailbox. Here it is stock: every accepted request reserves bottles. But a
 * genuine buyer whose first card is declined will legitimately try again, and a
 * limit that locks them out after two attempts loses a sale to a bank's fraud
 * heuristic.
 */
const LIMIT = { limit: 8, windowMs: 10 * 60 * 1_000 };

/** How long an unpaid card order may hold its bottles. Matches the cron route. */
const HOLD_MINUTES = 30;

/**
 * Release stock from card orders nobody came back to pay for.
 *
 * ## Why this is here and not only on a schedule
 *
 * The VPS crontab (`deploy/cron/khem.crontab`) runs the same sweep once a day —
 * the cadence it inherited from the Vercel Hobby plan, which refused anything
 * more frequent. Once a day is far too slow on its own: a basket abandoned at
 * 09:00 would hold its bottles until the small hours.
 *
 * So the sweep runs *here*, on the one event that both cares about the answer
 * and happens exactly as often as it needs to. A shopper reaching checkout is
 * the moment stale reservations matter, and running it **before**
 * `place_order()` means bottles freed by this call are available to this very
 * order — someone can buy the last bottle that an abandoned basket was sitting
 * on, instead of being told it is out of stock.
 *
 * Cheap enough to be unremarkable: `order_unpaid_card_idx` is a partial index
 * over exactly the at-risk rows, so the usual result is zero rows and one round
 * trip. On Pro, tighten the cron and this becomes pure redundancy — which is
 * the right thing for it to become, not a reason to remove it.
 *
 * Never allowed to fail a sale. A sweep that errors leaves stock reserved a
 * little longer; a sweep that throws would refuse a customer's money.
 */
async function sweepStaleHolds(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
): Promise<void> {
  try {
    const { data, error } = await supabase.rpc("expire_unpaid_orders", {
      older_than_minutes: HOLD_MINUTES,
    });

    if (error) {
      console.error(`[checkout] sweep failed: ${error.message}`);
      return;
    }

    const cancelled = Array.isArray(data) ? data.length : 0;
    if (cancelled > 0) {
      console.info(`[checkout] released ${cancelled} stale hold(s) before placing.`);
    }
  } catch (cause) {
    console.error(
      "[checkout] sweep threw:",
      cause instanceof Error ? cause.message : "unknown error",
    );
  }
}

/**
 * Turn a `place_order()` raise into something the visitor can act on.
 *
 * "Nefertem has only 2 in stock" is not a field error a schema could have
 * caught — the answer lives in a row that may change between the page being
 * rendered and the button being pressed. The database raises with a sentence;
 * this decides which translated message frames it.
 *
 * The sentence itself is English-only and rides along as `detail`, shown
 * beneath the translated line rather than instead of it. Translating a message
 * built inside Postgres would mean parsing it, and a checkout that guesses at
 * the shape of an error string is a checkout that shows the wrong one.
 */
/**
 * The reason code a discount refusal travelled with, if it did.
 *
 * `supabase/sql/0040_discount_refusal_detail.sql` puts `DISCOUNT:<reasonCode>`
 * in the exception's `hint`, which is the one channel that carries a *name*
 * rather than a sentence — and a name is the only thing this action is willing
 * to translate, per the header on `placementFailure` below.
 *
 * An unrecognised name is dropped rather than passed on: the client would have
 * no sentence for it, and the English `detail` beside it is already true.
 */
function discountReasonFromHint(
  hint: string | null | undefined,
): DiscountRefusalCode | undefined {
  if (typeof hint !== "string" || !hint.startsWith("DISCOUNT:")) return undefined;

  const named = discountRefusalCodeSchema.safeParse(hint.slice("DISCOUNT:".length));
  return named.success ? named.data : undefined;
}

function placementFailure(message: string): CheckoutResult {
  if (message.includes("in stock")) {
    return { ok: false, formError: "outOfStock", detail: message };
  }

  if (message.includes("archived")) {
    return { ok: false, formError: "unavailable", detail: message };
  }

  /*
   * A refused Discovery Credit. `place_order()` raises a different sentence for
   * each reason — not yet delivered, expired, cancelled, already spent, wrong
   * account, no fragrance in the bag — and each is written for the customer,
   * so it is passed through as `detail` beneath the translated heading.
   *
   * English-only, like the stock message above it and for the same reason: the
   * server names a condition it could not have known in advance. The heading
   * the customer reads first is translated.
   */
  if (message.includes("Discovery Credit") || message.includes("credit")) {
    return { ok: false, formError: "creditRejected", detail: message };
  }

  /*
   * A refused benefit combination, or a refused redemption.
   *
   * `place_order()` raises these with `hint = 'BENEFIT:<code>'` beside a
   * sentence written for the customer — points against a code, against an
   * offer, against a promotion, against a credit, or simply more points than
   * the balance holds. Every one is passed through as `detail` beneath the
   * translated heading, like the stock and credit messages above.
   *
   * Checked before the discount branch below, because several of these
   * sentences legitimately contain the word "code" and would otherwise be
   * reported as a discount failure.
   */
  if (message.includes("KHEM Points") || message.includes("points")) {
    return { ok: false, formError: "pointsRejected", detail: message };
  }

  /*
   * A refused discount code. `resolve_discount()` returns a different sentence
   * for each reason — unrecognised, inactive, not started, expired, below the
   * minimum, capped, already used, nothing eligible in the bag — and every one
   * is written for the customer, so it is passed through beneath the translated
   * heading rather than flattened into "something went wrong".
   */
  if (message.includes("code")) {
    return { ok: false, formError: "discountRejected", detail: message };
  }

  return { ok: false, formError: "server" };
}

/**
 * "Save this address to my profile", acted on once the order exists.
 *
 * Adds a new entry to the address book and never edits one, which is what lets
 * a customer change a prefilled address at checkout without touching the saved
 * copy. Skipped when the book already holds the same place (`sameAddress`, the
 * comparison the form used to decide whether to offer the box at all).
 *
 * Goes through `saveAddress()` rather than writing `"Address"` here. That
 * action takes the owner from the session, validates against the table's own
 * bounds, resolves (or creates) the `"User"` row, and makes the address the
 * default only if it is the customer's first. A second copy of any of that
 * would be a second thing to keep in step.
 *
 * The address book needs one value the checkout does not ask for: a **label**.
 * The city stands in for it — true, and theirs to rename. The governorate and
 * postal code go through as the order carried them, usually empty: neither
 * form asks for them (`src/components/checkout/AddressFields.tsx`).
 *
 * The country is the ISO code the address book stores, and it can only be
 * Egypt: `checkoutSchema` has already refused anything else.
 *
 * Logs an error code at most. Never the name or the address.
 */
async function saveCheckoutAddress(
  clerkUserId: string,
  order: CheckoutData,
): Promise<void> {
  const place = {
    line1: order.line1,
    line2: order.line2,
    city: order.city,
    country: SHIPPING_COUNTRY,
  };

  const existing = await getAddressesForUser(clerkUserId);
  if (existing.some((saved) => sameAddress(saved, place))) return;

  const result = await saveAddress({
    label: order.city.slice(0, 60),
    recipient: order.customerName,
    line1: order.line1,
    line2: order.line2,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
    country: SHIPPING_COUNTRY,
    isDefault: false,
  });

  if (!result.ok) {
    console.error(`[checkout] address save refused: ${result.error}`);
  }
}

export async function placeCustomerOrder(
  input: CheckoutFormInput,
): Promise<CheckoutResult> {
  /*
   * Order is deliberate, and matches `src/actions/contact.ts`: cheapest and
   * most traffic-shedding first, so nothing that costs stock or a metered call
   * runs before the throttle.
   *
   * 1. Honeypot. A bot walked the DOM. Report success and do nothing — telling
   *    a scraper it was detected only teaches it to adapt. It gets a plausible
   *    number that belongs to no order.
   */
  if (input.company.length > 0) {
    return { ok: true, orderNumber: "KHEM-0000-0000", paymentMethod: "CASH" };
  }

  // 2. Throttle, before any parsing or database call.
  if (isRateLimited("checkout", await clientKey(), LIMIT)) {
    return { ok: false, formError: "rateLimited" };
  }

  /*
   * 3. Authoritative validation, and — for the country — the *only* gate.
   *
   * The house delivers within Egypt, and `checkoutSchema` is what enforces it:
   * a country that is not Egypt fails the `country` field with `outsideEgypt`.
   *
   * Deliberately judged from the **submitted country** rather than from
   * the visitor-country header (`src/lib/geo.ts`). The header decides what the form's dropdown starts
   * at and nothing more, because it is routinely wrong about people standing in
   * Cairo — a VPN, a corporate proxy, a carrier homed abroad — and a refusal
   * such a customer cannot correct is a lost order defending against nothing.
   * The parcel goes to the address below regardless, and that is what
   * fulfilment reads.
   *
   * The form checked the same rule and disabled its own button; that was an
   * affordance. This is the boundary.
   */
  const parsed = checkoutSchema.safeParse(input);

  if (!parsed.success) {
    console.error("[checkout] validation failed:", parsed.error.issues);
    return {
      ok: false,
      formError: "validation",
      fieldErrors: checkoutFieldErrors(parsed.error),
    };
  }

  /*
   * 3a. The card rail, as a boundary rather than an affordance.
   *
   * `PaymentStep` hides the card panel when the server says it is unavailable,
   * and that is all it is: a courtesy to the visitor. The method arrives in the
   * request body like everything else on this form, so a request that simply
   * says `CARD` while the rail is off would otherwise be written straight through
   * — creating an order that reserves bottles, can never be paid for, and holds
   * that stock until the sweeper reaches it thirty minutes later. No downstream
   * check catches it: `startOnlinePayment` (`src/lib/paymob/start.ts`) correctly refuses, but by then the
   * order exists and the stock has already moved.
   *
   * Asked of `canPayOnline()` rather than of key presence, so that switching
   * `PAYMOB_PAYMENT_ENABLED` off closes this door too — and, while the keys are
   * Paymob *test* keys, so that only a signed-in admin can place a card order
   * (the admin-only sandbox, prompts/paymob-payments.md decision 4). Decided
   * here, on the server, not by what the payment step chose to show.
   *
   * `unconfigured` rather than a new key: the visitor's problem is identical to
   * a missing Supabase key below — the house cannot take this order right now —
   * and the dictionary already says so in both languages.
   */
  /*
   * 3b. Is this a TEST order? (0110, prompts/admin-test-mode.md)
   *
   * Only for a signed-in admin — `getAdminActor()` reads the verified Clerk
   * session and the `ADMIN_EMAILS` allowlist; nothing in the request can say
   * "test". It is one while Desk test mode is on, and always for a card order
   * on Paymob test keys (the admin-only sandbox, as before launch). A customer's
   * order is never a test order, test mode or not.
   */
  const rail = paymentRail();
  const wantsCard = parsed.data.paymentMethod === "CARD";
  const testMode = await getTestMode();
  const mayBeTest = testMode || (wantsCard && rail === "test");
  const isAdmin = mayBeTest ? Boolean(await getAdminActor()) : false;
  const isTestOrder = isAdmin && mayBeTest;

  if (wantsCard) {
    const allowed = isTestOrder ? canPayTestOrderOnline() : canPayOnline(false);
    if (!allowed) {
      console.error(
        `[checkout] CARD requested but not available (${isTestOrder ? "test order, no test keys" : `rail ${rail}`}).`,
      );
      return { ok: false, formError: "unconfigured" };
    }
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    console.error("[checkout] SUPABASE_SECRET_KEY is not set; no order written.");
    return { ok: false, formError: "unconfigured" };
  }

  // 4. Ids → slugs and prices. The slugs are what `place_order()` takes; the
  //    subtotal exists only to compute the delivery fee below.
  const resolution = await resolveCartToLines(parsed.data.items);

  if (!resolution.ok) {
    return {
      ok: false,
      formError: resolution.reason === "missing" ? "cartChanged" : "unconfigured",
      detail: resolution.productName,
    };
  }

  // 5. The one figure the database cannot derive. Same function the cart page
  //    used to quote it, so the total shown and the total charged come from one
  //    implementation — which is the promise `src/lib/cart.ts` opens with.
  //
  //    The terms are re-read here rather than taken from the request. The
  //    browser was handed them by the layout and priced the bag with them, but
  //    what a browser sends is a claim; `"DeliverySetting"` is the fact. A
  //    tampered payload cannot buy cheap delivery, and a bag priced before an
  //    editor changed the fee is charged the fee in force at the moment the
  //    order is written.
  //
  //    Steps 5, 6 and 7 do not depend on one another, so they run together
  //    rather than one after the other: three round trips become one wait.
  //
  // 6. Free anything abandoned before asking for stock, so a bottle held by a
  //    basket nobody paid for is available to the person standing here now.
  //
  // 7. Identity from the session, never from the body. A guest gets null here
  //    and their order correctly never appears in anybody's portal.
  const [deliveryTerms, , clerkUserId] = await Promise.all([
    getDeliveryTerms("ONLINE"),
    sweepStaleHolds(supabase),
    getUserId(),
  ]);
  const shipInCents = shippingInCents(resolution.subtotalInCents, deliveryTerms);

  const { data, error } = await supabase.rpc("place_order", {
    payload: {
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
      clerkUserId: clerkUserId ?? "",
      // Never `OFFLINE` from this path. It is what separates storefront revenue
      // from walk-ins in `"DailySales"`.
      channel: "ONLINE",
      // TEST-… number and paymentTest, decided above from the admin's session.
      testOrder: isTestOrder,
      paymentMethod: parsed.data.paymentMethod,
      locale: parsed.data.locale,
      note: parsed.data.note,
      shipLine1: parsed.data.line1,
      shipLine2: parsed.data.line2,
      shipCity: parsed.data.city,
      shipState: parsed.data.state,
      shipPostalCode: parsed.data.postalCode,
      shipCountry: parsed.data.country,
      shipInCents,
      /*
       * The credit id, passed straight through. Nothing here checks whether it
       * may be used: the owner is compared against `clerkUserId` above — which
       * came from `getUserId()`, a verified session — and the balance,
       * eligibility and expiry are read inside `place_order()` under a row
       * lock. Validating here as well would be a check that can go stale
       * between this line and the write.
       */
      creditId: parsed.data.creditId,
      /*
       * Forwarded unexamined, for the same reason as the credit id above: every
       * question about it — is it real, active, in date, within its caps, does
       * it apply to anything in this bag — is answered by `resolve_discount()`
       * against the order being written, under a lock. A check here could go
       * stale between this line and that one.
       */
      discountCode: parsed.data.discountCode,
      /*
       * A count, forwarded unexamined for the third time and for the third
       * identical reason: what those points are worth, whether the balance
       * covers them, whether the house's caps permit them and whether any other
       * benefit on this order forbids them are all decided by
       * `resolve_points_redemption()` and the ladder around it, inside
       * `place_order()`, under an advisory lock. A check here could go stale
       * between this line and that one.
       */
      pointsToRedeem: parsed.data.pointsToRedeem,
      /*
       * Gift cards, by slug like the items they ride on (0101). Complimentary:
       * `place_order()` checks them and stores them, and no figure moves.
       */
      gifts: parsed.data.gifts.flatMap((card) => {
        const line = resolution.lines.find((entry) => entry.productId === card.productId);
        return line
          ? [{ slug: line.slug, recipient: card.recipient, message: card.message }]
          : [];
      }),
      items: resolution.lines.map((line) => ({
        slug: line.slug,
        quantity: line.quantity,
      })),
    },
  });

  if (error) {
    console.error(`[checkout] place_order failed: ${error.message}`);

    /*
     * A discount refusal is the one failure whose *reason* the database names,
     * so it is the one the visitor can be shown in their own language. Anything
     * else — stock, archived, a credit — keeps the English sentence beneath the
     * translated heading, for the reason `placementFailure` gives.
     */
    // A gift card the database refused (0101): send the shopper back to the bag.
    if (typeof error.hint === "string" && error.hint.startsWith("GIFT:")) {
      return { ok: false, formError: "gifts" };
    }

    const reasonCode = discountReasonFromHint(error.hint);
    const failure = placementFailure(error.message);

    return reasonCode !== undefined && !failure.ok
      ? { ...failure, reasonCode }
      : failure;
  }

  const orderNumber = typeof data === "string" ? data : "";

  if (orderNumber === "") {
    console.error("[checkout] place_order returned no order number.");
    return { ok: false, formError: "server" };
  }

  console.info(
    `[checkout] ${orderNumber} placed — ${parsed.data.paymentMethod}, ${resolution.lines.length} line(s)`,
  );

  /*
   * Stock just moved, so every surface printing a sold-out badge or a remaining
   * count is stale. Done after the response has gone: it reads the whole
   * catalogue, and the customer has no reason to wait for it. The sale is
   * already recorded, so a failure here only logs.
   */
  /*
   * The customer asked to keep this address. Only with a session, whatever the
   * request said, and only now that the order exists. It runs after the
   * response and can never fail or slow the sale: the parcel is going to the
   * address on the order either way.
   *
   * A card order saves here, at placement, rather than when it is paid. The
   * customer asked for the address to be kept, not for the payment to succeed
   * first.
   */
  if (parsed.data.saveAddress && clerkUserId) {
    const order = parsed.data;
    after(async () => {
      try {
        await saveCheckoutAddress(clerkUserId, order);
      } catch (cause) {
        console.error(
          `[checkout] ${orderNumber} address save failed:`,
          cause instanceof Error ? cause.message : "unknown error",
        );
      }
    });
  }

  /*
   * The phone, kept on the profile so the next checkout is pre-filled — but
   * only when the profile has none (`rememberCheckoutPhone` updates where
   * `phone is null`), and only for a number the profile itself would accept.
   * A number already saved is never replaced from here. After the response,
   * like the address; it can never fail the sale.
   */
  const checkoutPhone = normalisePhone(parsed.data.customerPhone);
  if (clerkUserId && isValidPhone(checkoutPhone)) {
    const owner = clerkUserId;
    after(async () => {
      try {
        await rememberCheckoutPhone(owner, checkoutPhone);
      } catch (cause) {
        console.error(
          `[checkout] ${orderNumber} phone save failed:`,
          cause instanceof Error ? cause.message : "unknown error",
        );
      }
    });
  }

  const soldSlugs = resolution.lines.map((line) => line.slug);
  after(async () => {
    try {
      await revalidateProductsBySlug(soldSlugs);
    } catch (cause) {
      console.error(
        `[checkout] ${orderNumber} revalidation failed:`,
        cause instanceof Error ? cause.message : "unknown error",
      );
    }
  });

  if (parsed.data.paymentMethod === "CASH") {
    /*
     * The order is PROCESSING, and both emails go now, but not before the
     * customer is answered. Reading the order back and sending two emails is
     * the slowest part of this action and nothing the customer sees depends on
     * it, so it runs after the response. A failure is logged and never reaches
     * them: the order is already written.
     */
    after(async () => {
      try {
        const order = await getOrderForMailByNumber(orderNumber);

        if (!order) {
          console.error(`[checkout] ${orderNumber} placed but could not be read back.`);
          return;
        }

        await announceOrder(order);
      } catch (cause) {
        console.error(
          `[checkout] ${orderNumber} announce failed:`,
          cause instanceof Error ? cause.message : "unknown error",
        );
      }
    });

    return { ok: true, orderNumber, paymentMethod: "CASH" };
  }

  // Card: the order id is needed for the payment intent, so it is read now.
  const order = await getOrderForMailByNumber(orderNumber);

  // A TEST order carries "paymentTest" from the moment place_order() writes it
  // (0110), so it is never paid with live keys and never counted in reports.

  if (!order) {
    // The row exists — `place_order()` returned its number — so this is a read
    // failure, not a write one.
    console.error(`[checkout] ${orderNumber} placed but could not be read back.`);
    return {
      ok: true,
      orderNumber,
      paymentMethod: parsed.data.paymentMethod,
    };
  }

  // Card: the order is PROCESSING and its stock is held. No customer email — an
  // unpaid order is not a confirmed one, and the Paymob callback sends both
  // messages once the money moved.
  return {
    ok: true,
    orderNumber,
    orderId: order.id,
    paymentMethod: "CARD",
  };
}
