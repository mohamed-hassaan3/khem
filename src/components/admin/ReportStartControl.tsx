"use client";

/**
 * "Counting from" — Finance (0109_reports_real_orders.sql).
 *
 * The owner marks the first real order once it arrives; every money report
 * then counts from it. It can be moved or cleared, because more testing may
 * happen first. Sandbox (Paymob test-key) payments never count, mark or no
 * mark. Choosing asks once before it changes the figures.
 */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setReportStart } from "@/src/actions/admin/finance";
import { AdminResultNotice } from "@/src/components/admin/fields";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { ReportStart, ReportStartCandidate } from "@/src/services/admin/report-start";

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Cairo" });
}

export default function ReportStartControl({
  current,
  candidates,
}: {
  current: ReportStart | null;
  candidates: readonly ReportStartCandidate[];
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [choice, setChoice] = useState(current?.orderId ?? "");
  const [armed, setArmed] = useState<"set" | "clear" | null>(null);
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const chosen = candidates.find((order) => order.id === choice) ?? null;

  function save(orderId: string | null) {
    setResult(null);
    startTransition(async () => {
      const outcome = await setReportStart({ orderId });
      setArmed(null);
      if (!outcome.ok) {
        setResult(outcome);
        return;
      }
      toast(outcome.message);
      router.refresh();
    });
  }

  return (
    <section className="mb-8 space-y-4 rounded-xl border border-ground-border bg-stone/40 p-4 sm:p-5" aria-labelledby="counting-from">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 id="counting-from" className="font-heading text-[13px] uppercase tracking-[0.16em] text-ground">
          Counting from
        </h3>
        {current ? (
          <span className="inline-flex h-6 items-center rounded-full border border-success/40 px-2.5 text-[11px] text-success">
            {current.orderNumber} · {day(current.placedAt)}
          </span>
        ) : (
          <span className="inline-flex h-6 items-center rounded-full border border-warning/40 px-2.5 text-[11px] text-warning">
            Every order counts — no first order marked yet
          </span>
        )}
      </header>

      <p className="max-w-2xl text-[13px] leading-relaxed text-ground-muted">
        When the first real customer order arrives, choose it here. Sales, Finance, Today and Items sold then count from that
        order on. Orders before it stay in Orders. Paymob test payments never count. You can move this later if you test again.
      </p>

      <AdminResultNotice result={result} />

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 flex-1 gap-1.5" htmlFor="report-start-order">
          <span className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">First real order</span>
          <select
            id="report-start-order"
            value={choice}
            onChange={(event) => {
              setChoice(event.target.value);
              setArmed(null);
            }}
            className="field h-10 min-w-0"
          >
            <option value="">Choose an order…</option>
            {candidates.map((order) => (
              <option key={order.id} value={order.id}>
                {order.orderNumber} · {day(order.placedAt)} · {order.customerName}
                {order.status === "CANCELLED" ? " · cancelled" : ""}
                {order.paymentTest ? " · test payment" : ""}
              </option>
            ))}
          </select>
        </label>

        {armed === "set" && chosen ? (
          <span className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => save(chosen.id)}
              className="h-10 cursor-pointer rounded-lg border border-ground bg-ground px-4 text-[13px] text-ground-bg transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isPending ? "Saving…" : `Yes, count from ${chosen.orderNumber}`}
            </button>
            <button type="button" onClick={() => setArmed(null)} className="h-10 cursor-pointer px-2 text-[12px] text-ground-muted underline underline-offset-4">
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={isPending || !chosen || chosen.id === current?.orderId}
            onClick={() => setArmed("set")}
            className="h-10 cursor-pointer rounded-lg border border-ground-border px-4 text-[13px] text-ground transition-colors hover:border-gold/40 disabled:cursor-default disabled:opacity-40"
          >
            Count from this order
          </button>
        )}

        {current ? (
          armed === "clear" ? (
            <span className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => save(null)}
                className="h-10 cursor-pointer rounded-lg border border-danger/50 px-4 text-[13px] text-danger transition-colors hover:bg-danger/10"
              >
                Yes, count every order
              </button>
              <button type="button" onClick={() => setArmed(null)} className="h-10 cursor-pointer px-2 text-[12px] text-ground-muted underline underline-offset-4">
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setArmed("clear")}
              className="h-10 cursor-pointer px-2 text-[12px] text-ground-muted underline underline-offset-4"
            >
              Remove the mark
            </button>
          )
        ) : null}
      </div>
    </section>
  );
}
