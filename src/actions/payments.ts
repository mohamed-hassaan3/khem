"use server";

/**
 * Start a Paymob payment for an order the visitor just placed (or is retrying).
 *
 * A Server Action is a public endpoint like any other: every guard lives in
 * `startPaymobCheckout()` — the rail and the admin-only test rule, the rate
 * limit, the order checks, the amount read from the database. Nothing here
 * trusts its input beyond handing it on.
 */

import { startPaymobCheckout, type StartPaymentResult } from "@/src/lib/paymob/start";

export async function startOnlinePayment(input: unknown): Promise<StartPaymentResult> {
  return startPaymobCheckout(input);
}
