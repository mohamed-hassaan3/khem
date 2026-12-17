/**
 * "Your privilege ends soon" — one letter per unused personal code, about three
 * days before it expires (prompts/privilege-ending-reminder.md, 0120).
 *
 * ## When it arrives
 *
 * The VPS crontab runs this hourly at :45. A grant is proposed when its code
 * ends between 48 and 72 hours from now, so the letter arrives about three days
 * before. Grants with less than 48 hours left are never written to.
 *
 * ## Who receives it
 *
 * Decided in Postgres (`grant_expiry_eligible`): the code is unused, active and
 * not fully redeemed, and the holder has not said no — not suppressed, not off
 * the Inner Circle. The claim re-checks it before the send.
 *
 * ## Authentication
 *
 * A bearer `CRON_SECRET`, compared in constant time before any database call.
 */

import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { sendPrivilegeReminder } from "@/src/lib/email/privilege-reminder-mail";
import {
  getGrantExpiryRecipient,
  listGrantsAwaitingExpiryReminder,
  markGrantExpiryReminded,
} from "@/src/services/privilege-reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_HOURS = 48;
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
    console.error("[cron] CRON_SECRET is not set; privilege-reminder run refused.");
    return NextResponse.json({ error: "unconfigured" }, { status: 500 });
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!tokenMatches(provided, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const grants = await listGrantsAwaitingExpiryReminder(MIN_HOURS, MAX_HOURS, MAX_PER_RUN);

  let claimed = 0;
  let sent = 0;

  for (const grant of grants) {
    if (!(await markGrantExpiryReminded(grant))) continue;
    claimed += 1;

    const recipient = await getGrantExpiryRecipient(grant);
    if (!recipient) continue;

    await sendPrivilegeReminder(recipient);
    sent += 1;
  }

  // Counts only — who was written to is not this log's business.
  if (sent > 0) console.info(`[cron] Sent ${sent} privilege reminder(s).`);

  return NextResponse.json({ proposed: grants.length, claimed, sent });
}
