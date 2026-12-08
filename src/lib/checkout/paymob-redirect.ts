/**
 * The browser's half of a Paymob payment (prompts/paymob-payments.md, decision 1).
 *
 * The customer pays on Paymob's hosted Unified Checkout and comes back to
 * `/checkout/confirmed`. Two small jobs live here:
 *
 * 1. **Leave safely.** Ask `/api/checkout/intent` for the checkout URL and go
 *    there — but only if it really is Paymob's checkout. A response that names
 *    any other origin is refused, so even a compromised response cannot send a
 *    customer to a look-alike payment page.
 * 2. **Remember the payment in this tab.** The order id (a uuid, never shown on
 *    the public confirmation page) and whether this purchase came from the bag
 *    are kept in `sessionStorage`, so that on return this tab — and only this
 *    tab — can retry the payment or clear the bag once the payment is confirmed.
 *    Nothing here grants anything: the server decides every step.
 */

const STORAGE_KEY = "khem:pending-payment";

/** Paymob Egypt's hosted checkout. Anything else is not a place we send customers. */
const PAYMOB_CHECKOUT_PREFIX = "https://accept.paymob.com/unifiedcheckout/";

/** A pending payment older than this is stale (the order's window is 30 min). */
const MAX_AGE_MS = 45 * 60 * 1_000;

export interface PendingPayment {
  orderId: string;
  orderNumber: string;
  /** True when the purchase came from the bag, so the bag empties once paid. */
  clearBag: boolean;
  savedAt: number;
}

export function rememberPendingPayment(payment: Omit<PendingPayment, "savedAt">): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payment, savedAt: Date.now() }));
  } catch {
    // Private mode or blocked storage: the payment still works, only the
    // in-tab retry and the automatic bag clearing are lost.
  }
}

export function readPendingPayment(orderNumber: string): PendingPayment | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingPayment>;
    if (
      typeof value.orderId !== "string" ||
      value.orderNumber !== orderNumber ||
      typeof value.savedAt !== "number" ||
      Date.now() - value.savedAt > MAX_AGE_MS
    ) {
      return null;
    }
    return { orderId: value.orderId, orderNumber, clearBag: value.clearBag === true, savedAt: value.savedAt };
  } catch {
    return null;
  }
}

export function forgetPendingPayment(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to do */
  }
}

export type StartPaymentResult = { ok: true } | { ok: false; code: string };

/**
 * Ask the server for a fresh Paymob checkout for this order and go there.
 * Resolves only on failure (on success the page navigates away).
 */
export async function startPaymobPayment(orderId: string): Promise<StartPaymentResult> {
  try {
    const response = await fetch("/api/checkout/intent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const payload: unknown = await response.json().catch(() => null);

    const record = typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>) : {};
    const checkoutUrl = typeof record.checkoutUrl === "string" ? record.checkoutUrl : null;

    if (!response.ok || !checkoutUrl) {
      return { ok: false, code: typeof record.error === "string" ? record.error : "paymentSetup" };
    }

    if (!checkoutUrl.startsWith(PAYMOB_CHECKOUT_PREFIX)) {
      console.error("[checkout] refused a payment URL outside Paymob's checkout.");
      return { ok: false, code: "paymentSetup" };
    }

    window.location.assign(checkoutUrl);
    return { ok: true };
  } catch {
    return { ok: false, code: "paymentSetup" };
  }
}
