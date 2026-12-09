"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import {
  forgetPendingPayment,
  readPendingPayment,
  startPaymobPayment,
} from "@/src/lib/checkout/paymob-redirect";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useCart } from "@/src/providers/cart-provider";
import { useDictionary } from "@/src/providers/i18n-provider";
import type { OrderConfirmation } from "@/src/types/checkout";

/**
 * The confirmation page's card-payment states (prompts/paymob-payments.md).
 *
 * A card order arrives here back from Paymob's page — often a second or two
 * before Paymob's callback has marked it paid. The page therefore never claims
 * a payment the server has not recorded:
 *
 * - **PAID** → the usual celebration (`children`), and the bag empties now —
 *   only now — if this tab's purchase came from the bag.
 * - **Not yet** → "confirming", re-reading the order on the server every few
 *   seconds for up to ~40 s. Paymob's `success=false` on the return URL (not
 *   signed, so it only ever *shortens* the wait, never confirms anything) skips
 *   straight to:
 * - **Not completed** → no money was taken; this tab may try again (a fresh
 *   Paymob checkout for the same order, inside its reservation window), or go
 *   back to the bag.
 *
 * The retry needs the order's private id, which only the tab that placed the
 * order holds (`sessionStorage`); it is never printed on this public page.
 */

const POLL_MS = 3_000;
const MAX_WAIT_MS = 40_000;

export default function PaymentReturn({
  order,
  children,
}: {
  order: OrderConfirmation;
  children: ReactNode;
}) {
  const dict = useDictionary();
  const copy = dict.checkout.confirmed.payment;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { clear } = useCart();

  const isPaid = order.paymentStatus === "PAID";
  const declined = searchParams.get("success") === "false";

  const [gaveUp, setGaveUp] = useState(declined);
  const [retrying, setRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);

  // Paid: empty the bag if this tab's purchase came from it, then forget.
  useEffect(() => {
    if (!isPaid) return;
    const pending = readPendingPayment(order.orderNumber);
    if (pending?.clearBag) clear();
    if (pending) forgetPendingPayment();
  }, [isPaid, order.orderNumber, clear]);

  // Not yet paid: re-read on the server for a while.
  useEffect(() => {
    if (isPaid || gaveUp) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - started > MAX_WAIT_MS) {
        window.clearInterval(timer);
        setGaveUp(true);
        return;
      }
      router.refresh();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [isPaid, gaveUp, router]);

  if (order.paymentMethod !== "CARD" || isPaid) return <>{children}</>;

  // Read at click time, never during render: the server has no sessionStorage,
  // and rendering from it would make the two passes disagree.
  const canRetry = gaveUp && order.status === "PROCESSING" && !retryFailed;

  async function retry() {
    const pending = readPendingPayment(order.orderNumber);
    if (!pending) {
      setRetryFailed(true);
      return;
    }
    setRetrying(true);
    const result = await startPaymobPayment(pending.orderId);
    if (!result.ok) {
      setRetrying(false);
      setRetryFailed(true);
    }
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="eyebrow mb-4">{order.orderNumber}</p>
      <h1 className="font-heading text-[clamp(26px,4vw,38px)] tracking-wide text-ground">
        {gaveUp ? copy.failedHeading : copy.confirmingHeading}
      </h1>
      <p className="mt-5 text-[15px] leading-relaxed text-ground-muted" role="status" aria-live="polite">
        {interpolate(gaveUp ? copy.failedBody : copy.confirmingBody, { order: order.orderNumber })}
      </p>

      {!gaveUp ? (
        <span aria-hidden="true" className="mt-10 block h-px w-24 animate-pulse bg-ground-accent/60 motion-reduce:animate-none" />
      ) : (
        <div className="mt-10 flex w-full max-w-xs flex-col gap-3">
          {canRetry ? (
            <button
              type="button"
              onClick={retry}
              disabled={retrying}
              className="btn btn-primary w-full justify-center disabled:opacity-60"
            >
              {retrying ? copy.retrying : copy.retry}
            </button>
          ) : (
            <p className="text-[13px] leading-relaxed text-ground-muted">{copy.retryUnavailable}</p>
          )}
          <LocaleLink href="/cart" className="btn btn-outline w-full justify-center">
            {copy.backToBag}
          </LocaleLink>
        </div>
      )}
    </section>
  );
}
