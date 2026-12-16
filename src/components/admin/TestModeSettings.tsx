"use client";

/**
 * Test mode — Settings (0110, prompts/admin-test-mode.md).
 *
 * One switch the owner controls, and a clean-up. While on, an order placed at
 * the storefront checkout by a signed-in admin is a TEST order (TEST-… number,
 * never in Sales or Finance, card payments to the Paymob sandbox). Customers
 * are never affected. The switch applies at once, like the gift switches;
 * deleting asks first.
 */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteTestOrders, setTestMode } from "@/src/actions/admin/settings";
import { AdminResultNotice, AdminToggle } from "@/src/components/admin/fields";
import { useAdminToast } from "@/src/providers/admin-toast-provider";

export default function TestModeSettings({
  enabled: initial,
  testOrderCount,
  cardTesting,
}: {
  enabled: boolean;
  testOrderCount: number;
  /** Whether a TEST order can be paid by card on this server right now. */
  cardTesting: boolean;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [enabled, setEnabled] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [isPending, startTransition] = useTransition();

  function flip(next: boolean) {
    setEnabled(next);
    setError(null);
    startTransition(async () => {
      const outcome = await setTestMode({ enabled: next });
      if (!outcome.ok) {
        setEnabled(!next);
        setError(outcome.message);
        return;
      }
      toast(outcome.message);
      router.refresh();
    });
  }

  function clear() {
    setError(null);
    startTransition(async () => {
      const outcome = await deleteTestOrders();
      setArmed(false);
      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }
      toast(outcome.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <AdminResultNotice result={error ? { ok: false, message: error } : null} />

      <AdminToggle
        id="testMode"
        label="Test mode"
        description="On: orders you place at checkout while signed in as an admin are TEST orders, numbered TEST-…, left out of Sales, Finance and Today. They still hold stock and send their emails, so you can check everything. Customers are never affected. Phone and WhatsApp orders from the Desk are always real."
        checked={enabled}
        disabled={isPending}
        onChange={flip}
      />

      <div className={`rounded-lg border px-4 py-3 text-[13px] ${cardTesting ? "border-success/40 bg-success/5" : "border-ground-border bg-ivory/40"}`}>
        {cardTesting
          ? "Card payments on TEST orders go to the Paymob sandbox: use Paymob's test cards, no real money moves."
          : "TEST orders can be paid by cash on delivery. Card testing needs the Paymob sandbox keys on the server (see PAYMOB-SETUP.md)."}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ground-border pt-4">
        <p className="text-[13px] text-ground">
          {testOrderCount === 0 ? "No test orders." : `${testOrderCount} test ${testOrderCount === 1 ? "order" : "orders"} in Orders.`}
        </p>
        {testOrderCount > 0 ? (
          armed ? (
            <span className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={clear}
                className="h-10 cursor-pointer rounded-lg border border-danger/50 px-4 text-[13px] text-danger transition-colors hover:bg-danger/10 disabled:opacity-60"
              >
                {isPending ? "Deleting…" : `Yes, delete ${testOrderCount}`}
              </button>
              <button type="button" onClick={() => setArmed(false)} className="h-10 cursor-pointer px-2 text-[12px] text-ground-muted underline underline-offset-4">
                Keep them
              </button>
            </span>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setArmed(true)}
              className="h-10 cursor-pointer rounded-lg border border-ground-border px-4 text-[13px] text-ground transition-colors hover:border-danger/40 hover:text-danger"
            >
              Delete test orders
            </button>
          )
        ) : null}
      </div>
      <p className="text-[12px] text-ground-muted">
        Deleting cancels each test order first, so its bottles go back on the shelf and any code, points or credit it used are
        returned. Real orders are never touched.
      </p>
    </div>
  );
}
