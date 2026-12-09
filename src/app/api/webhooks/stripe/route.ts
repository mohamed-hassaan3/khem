/**
 * Retired. KHEM no longer uses Stripe (prompts/paymob-payments.md); online
 * payments arrive through `/api/webhooks/paymob`.
 *
 * Kept as a stub answering **410 Gone** rather than deleted, so that an endpoint
 * still registered in a Stripe dashboard stops retrying instead of hammering a
 * 404 — 410 tells a webhook sender the address is permanently gone. Nothing is
 * read, verified, logged or acted on.
 */

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function POST(): NextResponse {
  return NextResponse.json({ error: "gone" }, { status: 410 });
}
