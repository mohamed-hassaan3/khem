import "server-only";

import { z } from "zod";

import { getSupabaseAdmin } from "@/src/lib/supabase";

/**
 * "Counting from" — the first real order (0109_reports_real_orders.sql).
 *
 * The owner chooses it in Finance. Every money report (Sales, Finance, Today,
 * Items sold) counts orders placed at or after it, and never counts a Paymob
 * sandbox payment. Unset means every order counts, as before 0109.
 *
 * Reads only order number, date, name and status — never contact details.
 */

export interface ReportStart {
  orderId: string;
  orderNumber: string;
  placedAt: string;
}

export interface ReportStartCandidate {
  id: string;
  orderNumber: string;
  placedAt: string;
  customerName: string;
  status: string;
  paymentTest: boolean;
}

const candidateSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  placedAt: z.string(),
  customerName: z.string(),
  status: z.string(),
  paymentTest: z.boolean().default(false),
});

export async function getReportStart(): Promise<ReportStart | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase.from("BoutiqueSetting").select('"reportsFromOrderId"').limit(1).maybeSingle();
  if (error || !data) {
    if (error) console.error(`[admin] getReportStart failed: ${error.message}`);
    return null;
  }

  const orderId = (data as { reportsFromOrderId?: string | null }).reportsFromOrderId ?? null;
  if (!orderId) return null;

  const { data: order, error: orderError } = await supabase
    .from("Order")
    .select("id, orderNumber, placedAt")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError || !order) return null;

  return { orderId: order.id as string, orderNumber: order.orderNumber as string, placedAt: order.placedAt as string };
}

/** The newest orders, to choose the first real one from. */
export async function listReportStartCandidates(limit = 30): Promise<ReportStartCandidate[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Order")
    .select("id, orderNumber, placedAt, customerName, status, paymentTest")
    .order("placedAt", { ascending: false })
    .limit(limit);

  if (error) {
    console.error(`[admin] listReportStartCandidates failed: ${error.message}`);
    return [];
  }

  return (data ?? []).flatMap((row) => {
    const parsed = candidateSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}
