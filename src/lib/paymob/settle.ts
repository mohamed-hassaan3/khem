import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { announceOrder, notifyCustomerOfOrder } from "@/src/lib/email/send-order-mail";
import { getOrderForMail } from "@/src/services/orders";

import type { PaymobTransaction } from "./api";
import { paymobConfigForOrder } from "./server";
import { SETTLEMENT_CURRENCY, classifyTransaction, orderIdFromReference } from "./outcome";

/**
 * What a Paymob transaction means for an order, and the one path that applies
 * it. Shared by the callback (`/api/webhooks/paymob`), reconciliation
 * (`/api/cron/reconcile-payments`) and the sweeper's last look, so a payment is
 * settled by exactly the same rules however the news arrives.
 *
 * The money rule (prompts/paymob-payments.md, decision 2): an order becomes PAID
 * only here, only for a transaction whose amount and currency equal the order's,
 * and only once — `settle_order_payment_paymob()` returns true a single time,
 * and that boolean is what sends the customer's email.
 */

export { SETTLEMENT_CURRENCY, classifyTransaction, orderIdFromReference, type TransactionOutcome } from "./outcome";

const ORDER_COLUMNS =
  "id, orderNumber, status, paymentStatus, paymentMethod, totalInCents, paymobTransactionId, paymentTest";

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalInCents: number;
  paymobTransactionId: string | null;
  paymentTest: boolean;
}

export async function readOrder(supabase: SupabaseClient, orderId: string): Promise<OrderRow | null> {
  const { data, error } = await supabase.from("Order").select(ORDER_COLUMNS).eq("id", orderId).maybeSingle();
  if (error) throw new Error(`order read failed: ${error.message}`);
  return (data as OrderRow | null) ?? null;
}

export type ApplyResult =
  | "settled"          // this call made the order PAID (email sent)
  | "already-paid"     // a duplicate — nothing to do
  | "refunded"         // this call recorded a refund/void
  | "ignored"          // pending/failed/unknown — nothing to change
  | "rejected";        // amount/currency/order mismatch — needs a person

/**
 * Apply a transaction Paymob has vouched for (a verified callback, or the
 * inquiry API over TLS with our own API key). Throws only on a transient
 * failure worth a retry (database unreachable), never on a mismatch.
 */
export async function applyTransaction(
  supabase: SupabaseClient,
  tx: PaymobTransaction,
  source: "callback" | "reconcile" | "sweeper",
): Promise<ApplyResult> {
  const outcome = classifyTransaction(tx);
  const orderId = orderIdFromReference(tx.order.merchant_order_id);

  if (!orderId) {
    console.warn(`[paymob] ${source}: transaction ${tx.id} carries no KHEM reference; ignored.`);
    return "ignored";
  }

  const order = await readOrder(supabase, orderId);
  if (!order) {
    console.warn(`[paymob] ${source}: transaction ${tx.id} names unknown order ${orderId}; ignored.`);
    return "ignored";
  }

  /*
   * The rail guard (0110, prompts/admin-test-mode.md). `integration_id` is part
   * of the signed message, and test and live integrations have different ids.
   * A TEST order may only be moved by a test integration, a real order only by
   * a live one — so a sandbox payment can never mark a real order paid, nor a
   * live payment a test one, whichever HMAC secret the callback was signed with.
   */
  const allowed = paymobConfigForOrder(order.paymentTest === true)?.integrationIds ?? [];
  if (tx.integration_id == null || !allowed.includes(tx.integration_id)) {
    console.error(
      `[paymob] ALERT ${source}: ${order.orderNumber} (${order.paymentTest ? "test" : "real"} order) ` +
        `got transaction ${tx.id} from integration ${tx.integration_id ?? "none"}, which is not one of its keys. Ignored; needs a person.`,
    );
    return "rejected";
  }

  if (outcome === "refunded" || outcome === "voided") {
    return applyRefund(supabase, order, tx, outcome, source);
  }

  if (outcome !== "paid") {
    // A decline leaves the order payable inside its window: the customer can
    // try another card (a fresh intention); the sweeper cleans up the rest.
    console.info(`[paymob] ${source}: ${order.orderNumber} transaction ${tx.id} ${outcome}; order left unpaid.`);
    return "ignored";
  }

  if (tx.amount_cents !== order.totalInCents || tx.currency.toUpperCase() !== SETTLEMENT_CURRENCY) {
    console.error(
      `[paymob] ALERT ${source}: ${order.orderNumber} amount mismatch — transaction ${tx.id} is ` +
        `${tx.amount_cents} ${tx.currency}, order is ${order.totalInCents} ${SETTLEMENT_CURRENCY}. Not settled; needs a person.`,
    );
    return "rejected";
  }

  if (order.paymentMethod !== "CARD") {
    console.error(`[paymob] ALERT ${source}: ${order.orderNumber} is a ${order.paymentMethod} order but transaction ${tx.id} paid it. Not settled; needs a person.`);
    return "rejected";
  }

  if (order.status === "CANCELLED") {
    // Paid after the sweeper cancelled and restocked it. Do not resurrect the
    // order silently: the stock may be gone. A person refunds or reinstates it.
    console.error(
      `[paymob] ALERT ${source}: ${order.orderNumber} was CANCELLED but transaction ${tx.id} paid ` +
        `${tx.amount_cents} piastres. Not settled; refund it or reinstate the order by hand.`,
    );
    return "rejected";
  }

  const { data, error } = await supabase.rpc("settle_order_payment_paymob", {
    order_id: order.id,
    transaction_id: tx.id,
    paymob_order_id: tx.order.id,
  });
  if (error) throw new Error(`settle failed: ${error.message}`);
  if (data !== true) return "already-paid";

  const mail = await getOrderForMail(order.id);
  if (mail) {
    console.info(`[paymob] ${order.orderNumber} paid (${source}).`);
    await announceOrder(mail);
  } else {
    console.error(`[paymob] ${order.orderNumber} settled but could not be read back for email.`);
  }
  return "settled";
}

async function applyRefund(
  supabase: SupabaseClient,
  order: OrderRow,
  tx: PaymobTransaction,
  outcome: "refunded" | "voided",
  source: string,
): Promise<ApplyResult> {
  if (order.status === "REFUNDED") return "already-paid";
  if (order.paymentStatus !== "PAID") {
    console.warn(`[paymob] ${source}: ${outcome} for ${order.orderNumber}, which is not PAID; ignored.`);
    return "ignored";
  }

  const { error } = await supabase.rpc("set_order_status", {
    order_id: order.id,
    next_status: "REFUNDED",
  });
  if (error) throw new Error(`refund status failed: ${error.message}`);

  console.info(`[paymob] ${order.orderNumber} ${outcome} via transaction ${tx.id} (${source}).`);
  const mail = await getOrderForMail(order.id);
  if (mail) await notifyCustomerOfOrder(mail, "refunded");
  return "refunded";
}
