"use server";

/**
 * Refund a Paymob-paid order from the desk (prompts/paymob-payments.md,
 * decision 10).
 *
 * The order is marked REFUNDED **only after Paymob confirms it**: the refund
 * API's 200 is not proof (Paymob's own guidance), so the transaction is re-read
 * through the inquiry API and must show `is_refunded` / `is_voided`. Only then
 * does `set_order_status()` record it — which restocks — and the customer is
 * written to, exactly as a desk refund always has.
 *
 * `requireAdmin()` is the first statement: a Server Action is a public endpoint
 * (AGENTS.md §10.1). Full refunds only, for now. Never retried automatically —
 * a retried refund is a double refund; the desk sees the message and decides.
 */

import { z } from "zod";

import { revalidateProductsBySlug, UNCONFIGURED } from "@/src/actions/admin/shared";
import { requireAdmin } from "@/src/lib/admin/auth";
import { notifyCustomerOfOrder } from "@/src/lib/email/send-order-mail";
import {
  PaymobApiError,
  getTransaction,
  refundTransaction,
  voidTransaction,
} from "@/src/lib/paymob/api";
import { getPaymobConfig } from "@/src/lib/paymob/server";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { AdminActionResult } from "@/src/schemas/admin";
import { getAdminOrderById } from "@/src/services/admin/orders";
import { getOrderForMail } from "@/src/services/orders";

const inputSchema = z.object({ orderId: z.string().uuid() });

export async function refundPaymobOrder(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That refund request is not valid." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const config = getPaymobConfig();
  if (!config) {
    return { ok: false, message: "Paymob is not configured on this server, so nothing can be refunded through it." };
  }

  // Read server-side: the page may be stale, and the row is the authority.
  const order = await getAdminOrderById(parsed.data.orderId);
  if (!order) return { ok: false, message: "That order no longer exists." };

  if (order.status === "REFUNDED") {
    return { ok: true, slug: order.orderNumber, message: "This order is already refunded." };
  }
  if (order.paymentProvider !== "PAYMOB" || !order.paymobTransactionId || order.paymentStatus !== "PAID") {
    return { ok: false, message: "Only an order paid through Paymob can be refunded here." };
  }
  if (order.paymentTest !== (config.mode === "test")) {
    return {
      ok: false,
      message: order.paymentTest
        ? "This is a test-mode order, and the server now holds live Paymob keys. Refund it from Paymob's test dashboard."
        : "This order was paid with live keys, and the server holds test keys. It cannot be refunded from here right now.",
    };
  }

  const transactionId = order.paymobTransactionId;

  try {
    // Refund first (settled payments). Paymob refuses a refund of a same-day,
    // unsettled payment — that one is voided instead.
    try {
      await refundTransaction(config, transactionId, order.totalInCents);
    } catch (refundError) {
      if (!(refundError instanceof PaymobApiError) || refundError.status === null) throw refundError;
      console.warn(`[admin] ${order.orderNumber} refund refused (${refundError.status}); trying a void.`);
      await voidTransaction(config, transactionId);
    }

    const tx = await getTransaction(config, transactionId);
    if (!tx.is_refunded && !tx.is_voided) {
      console.warn(`[admin] ${actor.email} refund of ${order.orderNumber} not yet confirmed by Paymob.`);
      return {
        ok: false,
        message:
          "Paymob accepted the request but has not confirmed the refund yet. Check the Paymob dashboard in a few minutes before trying again — do not refund twice.",
      };
    }
  } catch (cause) {
    console.error(
      `[admin] ${actor.email} refund of ${order.orderNumber} failed:`,
      cause instanceof Error ? cause.message : "unknown error",
    );
    return {
      ok: false,
      message: "Paymob did not accept the refund. Nothing was changed here; check the Paymob dashboard.",
    };
  }

  // Confirmed by Paymob. Claim it in the ledger so a later refund callback for
  // the same transaction is a recognised duplicate, then record and restock.
  await supabase.rpc("record_paymob_event", {
    transaction_id: transactionId,
    event_kind: "refunded",
    order_id: order.id,
  });

  const { error } = await supabase.rpc("set_order_status", {
    order_id: order.id,
    next_status: "REFUNDED",
  });
  if (error) {
    // Usually a race, not a failure: Paymob sends a signed callback for the
    // refund the moment it happens, and `/api/webhooks/paymob` may already
    // have marked the order REFUNDED (restocked, customer emailed) — after
    // which this second transition is refused. Re-read before alarming anyone.
    const { data: now } = await supabase.from("Order").select("status").eq("id", order.id).maybeSingle();
    if ((now as { status?: string } | null)?.status === "REFUNDED") {
      console.info(`[admin] ${actor.email} refunded ${order.orderNumber} via Paymob (recorded by its callback).`);
      await revalidateProductsBySlug(order.lines.map((line) => line.productSlug));
      return { ok: true, slug: order.orderNumber, message: "Refunded through Paymob. The customer has been told." };
    }
    console.error(`[admin] ${order.orderNumber} refunded at Paymob but not recorded: ${error.message}`);
    return {
      ok: false,
      message:
        "The money was refunded at Paymob, but the order could not be updated here. Set it to Refunded by hand — do not refund again.",
    };
  }

  console.info(`[admin] ${actor.email} refunded ${order.orderNumber} via Paymob.`);
  await revalidateProductsBySlug(order.lines.map((line) => line.productSlug));

  const record = await getOrderForMail(order.id);
  if (record?.customerEmail) await notifyCustomerOfOrder(record, "refunded");

  return { ok: true, slug: order.orderNumber, message: "Refunded through Paymob. The customer has been told." };
}
