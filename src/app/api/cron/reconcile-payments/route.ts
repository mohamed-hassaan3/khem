/**
 * Reconcile Paymob payments — every 10 minutes from the VPS crontab
 * (`deploy/cron/khem.crontab`, `deploy/cron/khem-cron.sh reconcile-payments`).
 *
 * Asks Paymob about card orders still UNPAID 5–60 minutes after they were
 * placed, and settles any it reports paid, through the same rules as the
 * callback (`src/lib/paymob/reconcile.ts`). It closes the "callback lost" gap —
 * a blocked request, a deploy at the wrong second — before the sweeper would
 * cancel and restock an order somebody paid for.
 *
 * Guarded by `CRON_SECRET` exactly like the other cron routes: fail closed when
 * unset, constant-time comparison. It only ever moves an order *towards* PAID,
 * and only on Paymob's word, but an unguarded endpoint that calls a payment
 * provider is still not one to leave open.
 */

import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { reconcileUnpaidCardOrders } from "@/src/lib/paymob/reconcile";
import { getSupabaseAdmin } from "@/src/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function tokenMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: Request): Promise<NextResponse> {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    console.error("[cron] CRON_SECRET is not set; reconciliation refused.");
    return NextResponse.json({ error: "unconfigured" }, { status: 500 });
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!tokenMatches(provided, expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "unconfigured" }, { status: 503 });

  const summary = await reconcileUnpaidCardOrders(
    supabase,
    { olderThanMinutes: 5, newerThanMinutes: 60, limit: 50 },
    "reconcile",
  );

  return NextResponse.json(summary, { status: summary.errors > 0 ? 207 : 200 });
}
