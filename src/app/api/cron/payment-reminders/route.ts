/**
 * "Payment not completed" — one letter to each customer whose card payment
 * never arrived (prompts/payment-and-bag-reminders.md,
 * supabase/sql/0114_payment_reminders.sql).
 *
 * ## When it arrives
 *
 * A card order nobody paid for is cancelled thirty minutes after it was placed,
 * by `expire_unpaid_orders()` — run by the sweep every fifteen minutes and by
 * every checkout — which stamps `"holdExpiredAt"`. The VPS crontab
 * (`deploy/cron/khem.crontab`) runs this route every fifteen minutes, five
 * minutes after the sweep, so the letter arrives **30 to 50 minutes** after the
 * order was placed.
 *
 * Orders the desk cancels by hand carry no stamp and are never written to.
 * Somebody who has placed another order since — paid, cash, or still paying —
 * is skipped inside the query.
 *
 * ## Claim, then send
 *
 * Exactly the feedback route's discipline: `mark_payment_reminder_sent()`
 * stamps the order before the letter goes to Resend, and only the caller whose
 * update matched sends. A lost letter is invisible; a duplicate is not.
 *
 * ## Authentication
 *
 * A bearer `CRON_SECRET`, compared in constant time before any database call.
 * Without it this is a public "email every recent customer" button.
 */

import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { notifyCustomerOfIncompletePayment } from "@/src/lib/email/send-order-mail";
import {
  getOrderForMail,
  listOrdersAwaitingPaymentReminder,
  markPaymentReminderSent,
} from "@/src/services/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * How far back a cancelled order is still worth a letter. Past this the moment
 * has gone, and a backlog (the job switched off for a day) must not send a
 * batch of letters about bags nobody remembers.
 */
const WITHIN_HOURS = 6;

/** A bound on one run: each order is one Resend call. The rest wait 15 minutes. */
const MAX_PER_RUN = 40;

function tokenMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);

  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: Request): Promise<NextResponse> {
  const expected = process.env.CRON_SECRET;

  if (!expected) {
    console.error("[cron] CRON_SECRET is not set; payment-reminder run refused.");
    return NextResponse.json({ error: "unconfigured" }, { status: 500 });
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!tokenMatches(provided, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const ids = await listOrdersAwaitingPaymentReminder(WITHIN_HOURS, MAX_PER_RUN);

  let claimed = 0;
  let sent = 0;

  for (const id of ids) {
    // Sequential, as the feedback route is: a provider rate limit should drop
    // the last letter of a run, not an arbitrary one.
    if (!(await markPaymentReminderSent(id))) continue;
    claimed += 1;

    const order = await getOrderForMail(id);
    if (!order) continue;

    await notifyCustomerOfIncompletePayment(order);
    sent += 1;
  }

  // Counts only — who was written to is not this log's business.
  if (sent > 0) console.info(`[cron] Sent ${sent} payment reminder(s).`);

  return NextResponse.json({ proposed: ids.length, claimed, sent });
}
