"use client";

/**
 * "Refund via Paymob" on a Paymob-paid order (prompts/paymob-payments.md,
 * decision 10). Two steps — arm, then confirm — because this moves real money
 * back and cannot be undone from here. The server (`refundPaymobOrder`) decides
 * everything; this only asks and reports.
 */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { refundPaymobOrder } from "@/src/actions/admin/refunds";
import { AdminFailureToast } from "@/src/components/admin/fields";

export default function PaymobRefundButton({
  orderId,
  amountLabel,
  isTest,
}: {
  orderId: string;
  amountLabel: string;
  isTest: boolean;
}) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await refundPaymobOrder({ orderId });
      setMessage({ ok: result.ok, text: result.message });
      setArmed(false);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <p className="eyebrow">Paymob{isTest ? " · test mode" : ""}</p>
      {!armed ? (
        <button
          type="button"
          onClick={() => {
            setMessage(null);
            setArmed(true);
          }}
          disabled={isPending}
          className="btn btn-outline w-full justify-center"
        >
          Refund {amountLabel} via Paymob
        </button>
      ) : (
        <div className="space-y-2 rounded-md border border-danger/40 p-3">
          <p className="text-[13px] leading-relaxed text-ground">
            Refund the full {amountLabel} to the customer&apos;s card or wallet? The order becomes Refunded
            and its stock returns to the shelf. This cannot be undone here.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={confirm}
              disabled={isPending}
              className="btn btn-primary flex-1 justify-center disabled:opacity-60"
            >
              {isPending ? "Refunding…" : "Confirm refund"}
            </button>
            <button
              type="button"
              onClick={() => setArmed(false)}
              disabled={isPending}
              className="btn btn-outline flex-1 justify-center"
            >
              Keep
            </button>
          </div>
        </div>
      )}
      <AdminFailureToast message={message && !message.ok ? message.text : null} />
      {message ? (
        <p role="status" className={`text-[13px] leading-relaxed ${message.ok ? "text-ground-muted" : "text-danger"}`}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
