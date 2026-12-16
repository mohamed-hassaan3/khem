import "server-only";

import { z } from "zod";

import { getAdminActor } from "@/src/lib/admin/auth";
import { clientKey, isRateLimited } from "@/src/lib/email/rate-limit";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { getSupabaseAdmin } from "@/src/lib/supabase";

import { PaymobApiError, createIntention, unifiedCheckoutUrl } from "./api";
import { canPayOnline, canPayTestOrderOnline, isPaymobPaymentEnabled, paymentRail, paymobConfigForOrder } from "./server";

/**
 * Start an online payment for an order: `{ orderId }` → Paymob's hosted checkout
 * URL, where the customer pays by card or wallet. Nothing else in either
 * direction (prompts/paymob-payments.md, decision 8). Called from the Server
 * Action `startOnlinePayment` (`src/actions/payments.ts`).
 *
 * ## Why a Server Action, not an API route (fixed 2026-12-12)
 *
 * It began as `POST /api/checkout/intent`. `src/proxy.ts` excludes `/api` from
 * its matcher, so Clerk's middleware never ran there and the admin check
 * (`getAdminActor()` → Clerk) threw: in test mode every request answered 500,
 * admins included. A Server Action is a POST to the checkout page itself, which
 * the proxy and Clerk do cover — and it removes a public route.
 *
 * ## The amount is not in the input
 *
 * It must not be possible to name it. The order was written by
 * `src/actions/checkout.ts` from catalogue rows under a lock; this reads
 * `"totalInCents"` off that row and asks Paymob for exactly that. The callback
 * checks it again before settling.
 *
 * ## Why an order id is safe to accept
 *
 * A uuid — not enumerable — and the guards below mean holding one buys nothing:
 * only an order still PROCESSING, UNPAID, CARD and inside its thirty-minute
 * window is payable. The worst a stolen id buys is paying somebody else's bill.
 *
 * ## A fresh intention per attempt
 *
 * Paymob's `client_secret` is single-use, so a customer returning after a
 * decline gets a new intention. `special_reference` is `<order id>.<attempt>`;
 * the callback reads the order id back from it. Its expiry never outlives the
 * order's window, so a payment cannot start after the sweeper may have
 * restocked the order.
 */

/** Beyond this, the sweeper may already have cancelled and restocked the order. */
const PAYMENT_WINDOW_MINUTES = 30;

/** Twenty attempts per ten minutes per client — as before (audit finding F5). */
const LIMIT = { limit: 20, windowMs: 10 * 60 * 1_000 };

const bodySchema = z.object({
  orderId: z.string().trim().uuid(),
});

const orderRowSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  status: z.string(),
  paymentStatus: z.string(),
  paymentMethod: z.string(),
  totalInCents: z.number().int().positive(),
  placedAt: z.string(),
  paymentTest: z.boolean(),
  customerName: z.string(),
  customerEmail: z.string().nullable(),
  customerPhone: z.string().nullable(),
  shipLine1: z.string().nullable(),
  shipCity: z.string().nullable(),
  shipState: z.string().nullable(),
  locale: z.string().nullable().optional(),
});

export type StartPaymentResult = { ok: true; checkoutUrl: string } | { ok: false; code: string };

function refuse(code: string): StartPaymentResult {
  return { ok: false, code };
}

/** Paymob wants every billing field; "NA" is its documented placeholder. */
function field(value: string | null | undefined, max = 100): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : "NA";
}

export async function startPaymobCheckout(input: unknown): Promise<StartPaymentResult> {
  // Before the body is even read: the house not taking online payments is a
  // complete answer, and nothing in the request could change it.
  // The kill switch, and nothing configured to pay with at all: a complete
  // answer, before the body is read.
  if (!isPaymobPaymentEnabled() || (paymentRail() === "off" && !canPayTestOrderOnline())) {
    return refuse("unconfigured");
  }

  if (isRateLimited("checkout-intent", await clientKey(), LIMIT)) {
    return refuse("rateLimited");
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return refuse("unconfigured");

  const parsed = bodySchema.safeParse(input);
  if (!parsed.success) return refuse("badRequest");

  const { data, error } = await supabase
    .from("Order")
    .select(
      "id, orderNumber, status, paymentStatus, paymentMethod, totalInCents, placedAt, paymentTest, " +
        "customerName, customerEmail, customerPhone, shipLine1, shipCity, shipState, locale",
    )
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (error) {
    console.error(`[checkout] intent lookup failed: ${error.message}`);
    return refuse("server");
  }

  const order = orderRowSchema.safeParse(data);
  if (!order.success) return refuse("notFound");
  const row = order.data;

  /*
   * The keys this order may use (0110). A TEST order: test keys only, and only
   * a signed-in admin may pay it — decided here on the server, as the
   * admin-only sandbox always was (decision 4). A real order: live keys only.
   */
  if (row.paymentTest && !(await getAdminActor())) return refuse("notAvailable");
  if (!row.paymentTest && !canPayOnline(false)) return refuse("notAvailable");
  const config = paymobConfigForOrder(row.paymentTest);
  if (!config) return refuse("unconfigured");

  const ageMs = Date.now() - Date.parse(row.placedAt);
  const remainingSeconds = Math.floor((PAYMENT_WINDOW_MINUTES * 60_000 - ageMs) / 1000);

  const isPayable =
    row.status === "PROCESSING" &&
    row.paymentStatus === "UNPAID" &&
    row.paymentMethod === "CARD" &&
    remainingSeconds > 60 &&
    // A test order is never paid with live keys, nor a real order with test keys.
    row.paymentTest === (config.mode === "test");

  if (!isPayable) return refuse("notPayable");

  const [firstName, ...rest] = row.customerName.trim().split(/\s+/);

  try {
    const intention = await createIntention(config, {
      amountCents: row.totalInCents,
      integrationIds: config.integrationIds,
      specialReference: `${row.id}.${Date.now().toString(36)}`,
      itemName: `KHEM order ${row.orderNumber}`,
      billing: {
        firstName: field(firstName, 50),
        lastName: field(rest.join(" "), 50),
        email: field(row.customerEmail, 200),
        phone: field(row.customerPhone, 40),
        street: field(row.shipLine1, 200),
        city: field(row.shipCity, 80),
        state: field(row.shipState, 80),
        country: "EGY",
      },
      notificationUrl: `${SITE_URL}/api/webhooks/paymob`,
      // Through the short-redirect hop, never straight to the page: Paymob
      // appends ~35 fields, and that URL on a proxied page overflowed nginx's
      // header buffer (502). See src/app/api/paymob/return/route.ts.
      redirectionUrl:
        `${SITE_URL}/api/paymob/return?ref=${encodeURIComponent(row.orderNumber)}` +
        (row.locale === "ar" ? "&lang=ar" : ""),
      expirationSeconds: remainingSeconds,
      extras: { orderNumber: row.orderNumber },
    });

    // Stored for reconciliation and the admin; not fatal if it fails — the
    // callback finds the order by its reference.
    const { error: stampError } = await supabase
      .from("Order")
      .update({
        paymentProvider: "PAYMOB",
        paymobIntentionId: intention.id,
        paymobOrderId: intention.intention_order_id ?? null,
        updatedAt: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("paymentStatus", "UNPAID");

    if (stampError) {
      console.error(`[checkout] ${row.orderNumber} intention not stamped: ${stampError.message}`);
    }

    return { ok: true, checkoutUrl: unifiedCheckoutUrl(config, intention.client_secret) };
  } catch (cause) {
    console.error(
      `[checkout] intention failed for ${row.orderNumber}:`,
      cause instanceof PaymobApiError ? cause.message : "unknown error",
    );
    return refuse("server");
  }
}
