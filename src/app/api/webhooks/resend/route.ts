/**
 * Resend's side of the conversation: what happened to an email after Resend
 * accepted it (prompts/email-delivery-alerts.md).
 *
 * Until this existed the site never heard about a bounce or a suppression —
 * the desk saw "Sent" for invitations Resend had silently refused to send
 * (2026-12-14). Each delivery event now updates one row per address in
 * `"EmailDeliveryIssue"`, which the admin shows next to that address.
 *
 * ## Signature verification is the authentication
 *
 * Public endpoint; Resend signs every request (Standard Webhooks / Svix
 * scheme), and `resend.webhooks.verify` checks the signature over the **raw**
 * body and rejects a stale timestamp (replay). So:
 *  - the body is read once as text and that exact text is verified;
 *  - a missing `RESEND_WEBHOOK_SECRET` is a 500, never a bypass;
 *  - nothing is parsed, logged or written before verification succeeds.
 *
 * ## Idempotency and order
 *
 * Resend retries until it gets a 2xx and may deliver an event twice or out of
 * order. `record_email_delivery_event()` keeps the newest event per address,
 * so a repeat changes nothing and an older event cannot undo a newer one.
 *
 * ## Logging
 *
 * The event type and Resend's email id only — never an address or a subject.
 */

import { NextResponse } from "next/server";

import { getEmailClient } from "@/src/lib/email/client";
import { deliveryUpdatesFor } from "@/src/lib/email/delivery-events";
import { getSupabaseAdmin } from "@/src/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Delivery events are small; anything near this is not one. */
const MAX_BODY_BYTES = 64 * 1024;

function answer(status: number, body: Record<string, string> = {}): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Resend sends `svix-*`; the Standard Webhooks names are accepted too. */
function header(request: Request, name: "id" | "timestamp" | "signature"): string {
  return request.headers.get(`svix-${name}`) ?? request.headers.get(`webhook-${name}`) ?? "";
}

export async function POST(request: Request): Promise<NextResponse> {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  const client = getEmailClient();
  const supabase = getSupabaseAdmin();
  if (!secret || !client || !supabase) {
    console.error("[resend-webhook] not configured (secret, Resend key or database missing); refused.");
    return answer(500, { error: "unconfigured" });
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return answer(413, { error: "tooLarge" });
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return answer(413, { error: "tooLarge" });

  let event: unknown;
  try {
    event = client.webhooks.verify({
      payload: raw,
      headers: {
        id: header(request, "id"),
        timestamp: header(request, "timestamp"),
        signature: header(request, "signature"),
      },
      webhookSecret: secret,
    });
  } catch {
    console.warn("[resend-webhook] signature check failed; refused.");
    return answer(401, { error: "signature" });
  }

  const type = typeof (event as { type?: unknown })?.type === "string" ? (event as { type: string }).type : "unknown";
  const updates = deliveryUpdatesFor(event);
  if (updates.length === 0) return answer(200, { status: "ignored" });

  const emailId = updates[0]?.resendEmailId ?? "-";
  for (const update of updates) {
    const { data, error } = await supabase.rpc("record_email_delivery_event", {
      p_email: update.email,
      p_kind: update.kind,
      p_reason: update.reason,
      p_subject: update.subject,
      p_resend_email_id: update.resendEmailId,
      p_occurred_at: update.occurredAt,
    });
    if (error) {
      // 500 so Resend retries; the function is idempotent.
      console.error(`[resend-webhook] ${type} ${emailId} not recorded: ${error.message}`);
      return answer(500, { error: "server" });
    }
    if (data === "recorded" || data === "cleared") {
      console.info(`[resend-webhook] ${type} ${emailId} ${String(data)}.`);
    }
  }

  return answer(200, { status: "ok" });
}
