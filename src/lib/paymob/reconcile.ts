import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getOrderTransactions } from "./api";
import { paymobConfigForOrder } from "./server";
import { applyTransaction, classifyTransaction, type ApplyResult } from "./settle";

/**
 * The safety net under the callback (prompts/paymob-payments.md, decision 9):
 * ask Paymob directly about card orders still UNPAID, and settle any that were
 * in fact paid — through the same `applyTransaction()` the callback uses, so a
 * payment found this way is checked and settled by identical rules, once.
 *
 * Reads through the inquiry API with our own API key over TLS, which is why it
 * needs no HMAC: the answer comes from Paymob, not from a caller.
 */

export interface ReconcileSummary {
  checked: number;
  settled: number;
  rejected: number;
  errors: number;
}

interface Candidate {
  id: string;
  orderNumber: string;
  paymobOrderId: string;
  paymentTest: boolean;
}

export async function reconcileUnpaidCardOrders(
  supabase: SupabaseClient,
  window: { olderThanMinutes: number; newerThanMinutes: number; limit: number },
  source: "reconcile" | "sweeper",
): Promise<ReconcileSummary> {
  const summary: ReconcileSummary = { checked: 0, settled: 0, rejected: 0, errors: 0 };

  // Nothing to ask with at all — and nothing was paid through us. Each order is
  // then asked with its own keys: a TEST order with test keys (0110).
  if (!paymobConfigForOrder(false) && !paymobConfigForOrder(true)) return summary;

  const now = Date.now();
  const { data, error } = await supabase
    .from("Order")
    .select("id, orderNumber, paymobOrderId, paymentTest")
    .eq("paymentMethod", "CARD")
    .eq("paymentStatus", "UNPAID")
    .eq("status", "PROCESSING")
    .not("paymobOrderId", "is", null)
    .lt("placedAt", new Date(now - window.olderThanMinutes * 60_000).toISOString())
    .gt("placedAt", new Date(now - window.newerThanMinutes * 60_000).toISOString())
    .order("placedAt", { ascending: true })
    .limit(window.limit);

  if (error) {
    console.error(`[paymob] ${source}: candidate read failed: ${error.message}`);
    summary.errors += 1;
    return summary;
  }

  for (const order of (data ?? []) as Candidate[]) {
    summary.checked += 1;
    try {
      const config = paymobConfigForOrder(order.paymentTest === true);
      if (!config) continue; // Its keys are not on this server any more.
      const transactions = await getOrderTransactions(config, order.paymobOrderId);
      for (const tx of transactions) {
        if (classifyTransaction(tx) !== "paid") continue;
        const result: ApplyResult = await applyTransaction(supabase, tx, source);
        if (result === "settled") summary.settled += 1;
        if (result === "rejected") summary.rejected += 1;
        if (result === "settled" || result === "already-paid") break;
      }
    } catch (cause) {
      summary.errors += 1;
      console.error(
        `[paymob] ${source}: ${order.orderNumber} inquiry failed:`,
        cause instanceof Error ? cause.message : "unknown error",
      );
    }
  }

  if (summary.settled > 0 || summary.rejected > 0) {
    console.info(`[paymob] ${source}: ${JSON.stringify(summary)}`);
  }
  return summary;
}
