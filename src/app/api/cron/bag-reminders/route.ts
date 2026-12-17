/**
 * "You left something behind" — one letter per bag, 24 hours after a signed-in
 * customer last changed it (prompts/payment-and-bag-reminders.md, part 2;
 * supabase/sql/0115_saved_bags.sql).
 *
 * ## When it arrives
 *
 * The VPS crontab (`deploy/cron/khem.crontab`) runs this hourly at :15, so the
 * letter arrives 24–25 hours after the last change to the bag. Bags older than
 * 72 hours are left alone, so a backlog never writes about last week's bag.
 *
 * ## Who receives it
 *
 * Decided in Postgres (`bags_awaiting_reminder`, `bag_owner_reachable`):
 * any account holder who has not said no (0117) — not suppressed, not off the
 * Inner Circle, account open — with no order since the bag last changed and no
 * bag reminder in the last 14 days. The
 * claim (`mark_bag_reminded`) re-checks all of it before the send.
 *
 * ## Authentication
 *
 * A bearer `CRON_SECRET`, compared in constant time before any database call.
 */

import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { sendBagReminder } from "@/src/lib/email/bag-reminder-mail";
import {
  getBagReminderRecipient,
  listBagsAwaitingReminder,
  markBagReminded,
} from "@/src/services/saved-bags";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** How long a bag must sit untouched. */
const MIN_HOURS = 24;
/** Past this the moment has gone. */
const MAX_HOURS = 72;
/** A bound on one run; the rest wait an hour. */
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
    console.error("[cron] CRON_SECRET is not set; bag-reminder run refused.");
    return NextResponse.json({ error: "unconfigured" }, { status: 500 });
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!tokenMatches(provided, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const owners = await listBagsAwaitingReminder(MIN_HOURS, MAX_HOURS, MAX_PER_RUN);

  let claimed = 0;
  let sent = 0;
  let skipped = 0;

  for (const owner of owners) {
    if (!(await markBagReminded(owner))) continue;
    claimed += 1;

    const recipient = await getBagReminderRecipient(owner);

    // Nothing left that can be bought: the claim stands, so this bag is not
    // proposed again, and no letter goes out about an empty shelf.
    if (!recipient || recipient.items.length === 0) {
      skipped += 1;
      continue;
    }

    await sendBagReminder(recipient);
    sent += 1;
  }

  // Counts only — who was written to is not this log's business.
  if (sent > 0) console.info(`[cron] Sent ${sent} bag reminder(s).`);

  return NextResponse.json({ proposed: owners.length, claimed, sent, skipped });
}
