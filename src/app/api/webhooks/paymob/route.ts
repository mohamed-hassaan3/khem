/**
 * Paymob's transaction-processed callback — the primary way an order becomes
 * paid (prompts/paymob-payments.md, decision 7). Reconciliation
 * (`/api/cron/reconcile-payments`) is the safety net, through the same
 * `applyTransaction()`.
 *
 * ## The signature is the authentication
 *
 * Public and sessionless by nature. Paymob signs `body.obj` with HMAC-SHA512 and
 * sends the digest as `?hmac=`; `verifyTransactionHmac()` checks it in constant
 * time. Nothing in the body is trusted, parsed for meaning, or logged before
 * that passes. A missing secret or a bad signature is **401** — never a bypass,
 * and Paymob's retries give a misconfigured secret the chance to be fixed
 * without losing the payment.
 *
 * ## Verified, then cross-checked
 *
 * A valid signature proves Paymob sent it, not that it pays the order it names
 * for the amount that order is owed: `applyTransaction()` compares amount,
 * currency and payment method against the row and settles nothing on any
 * disagreement.
 *
 * ## Idempotent, in two layers (as the Stripe webhook was)
 *
 * 1. `record_paymob_event(transaction id, kind)` — one handled row per
 *    transaction and outcome; a redelivery is answered 200 and does nothing.
 * 2. `settle_order_payment_paymob()` — true once per order; it gates the email.
 *
 * A handler that throws (database unreachable) withdraws its ledger claim and
 * answers 500 so Paymob retries; everything else answers 200.
 *
 * It never consults `PAYMOB_PAYMENT_ENABLED`: the flag stops *taking* payments,
 * never *recording* money that already moved.
 */

import { NextResponse } from "next/server";

import { transactionSchema } from "@/src/lib/paymob/api";
import { verifyTransactionHmac } from "@/src/lib/paymob/hmac";
import { paymobHmacSecrets } from "@/src/lib/paymob/server";
import { applyTransaction, classifyTransaction, orderIdFromReference } from "@/src/lib/paymob/settle";
import { getSupabaseAdmin } from "@/src/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A transaction callback is a few KB. Anything larger is not one. */
const MAX_BODY_BYTES = 64 * 1024;

function answer(status: number, body: Record<string, string> = { ok: "true" }): NextResponse {
  return NextResponse.json(body, { status });
}

export async function POST(request: Request): Promise<NextResponse> {
  // The store secret, and the sandbox one when TEST-order card payments are set
  // up (0110). Which secret matched decides nothing about the order: settlement
  // checks the signed integration id against the order's own keys.
  const secrets = paymobHmacSecrets();
  if (secrets.length === 0) {
    console.error("[paymob] PAYMOB_HMAC_SECRET is not set; callback refused.");
    return answer(500, { error: "unconfigured" });
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return answer(413, { error: "tooLarge" });

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return answer(413, { error: "tooLarge" });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return answer(400, { error: "badRequest" });
  }

  const envelope = body as { type?: unknown; obj?: unknown } | null;
  const obj = envelope?.obj;
  if (!obj || typeof obj !== "object") return answer(400, { error: "badRequest" });

  // Saved-card token callbacks are signed over a different field list and this
  // shop does not save cards; acknowledge so Paymob stops, act on nothing.
  if (typeof envelope?.type === "string" && envelope.type.toUpperCase() !== "TRANSACTION") {
    console.info(`[paymob] ${envelope.type} callback acknowledged and ignored.`);
    return answer(200);
  }

  const hmac = new URL(request.url).searchParams.get("hmac");
  const verdict =
    secrets.map((secret) => verifyTransactionHmac(obj, hmac, secret)).find((result) => result.ok) ??
    verifyTransactionHmac(obj, hmac, secrets[0]);
  if (!verdict.ok) {
    console.warn("[paymob] callback rejected: signature mismatch.");
    return answer(401, { error: "signature" });
  }
  if (verdict.nullRendering !== null) {
    // Pin this once seen for each payment method (see src/lib/paymob/hmac.ts).
    console.info(`[paymob] callback verified with null rendered as ${JSON.stringify(verdict.nullRendering)}.`);
  }

  const parsed = transactionSchema.safeParse(obj);
  if (!parsed.success) {
    // Signed by Paymob but not a shape we understand — nothing safe to apply,
    // and a retry cannot change it.
    console.error("[paymob] verified callback has an unexpected shape; ignored.");
    return answer(200);
  }

  const tx = parsed.data;
  const kind = classifyTransaction(tx);

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    console.error("[paymob] SUPABASE_SECRET_KEY is not set; callback not recorded.");
    return answer(500, { error: "unconfigured" });
  }

  const { data: fresh, error: ledgerError } = await supabase.rpc("record_paymob_event", {
    transaction_id: tx.id,
    event_kind: kind,
    order_id: orderIdFromReference(tx.order.merchant_order_id),
  });

  if (ledgerError) {
    // The ledger is a gate, not a dependency: carry on, layer 2 still holds.
    console.error(`[paymob] ledger write failed (${ledgerError.message}); handling anyway.`);
  } else if (fresh !== true) {
    console.info(`[paymob] transaction ${tx.id} (${kind}) already handled.`);
    return answer(200);
  }

  try {
    await applyTransaction(supabase, tx, "callback");
    return answer(200);
  } catch (cause) {
    console.error(
      `[paymob] handling transaction ${tx.id} failed:`,
      cause instanceof Error ? cause.message : "unknown error",
    );
    // Withdraw the claim so Paymob's retry is a first delivery, then ask for it.
    await supabase.rpc("forget_paymob_event", { transaction_id: tx.id, event_kind: kind });
    return answer(500, { error: "retry" });
  }
}
