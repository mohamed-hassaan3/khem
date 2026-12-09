import "server-only";

/**
 * Paymob configuration and the one question every payment path asks:
 * **may this visitor pay online right now?**
 *
 * Replaces `src/lib/stripe/server.ts` and keeps its two principles
 * (prompts/paymob-payments.md, decisions 3–5):
 *
 * - **Activation is a decision, not a side effect of a key landing.** Keys alone
 *   do nothing; `PAYMOB_PAYMENT_ENABLED` must also say `true`/`1`. Every other
 *   value — absent, empty, a typo — is off.
 * - **It is a kill switch for taking payments, never for recording them.** The
 *   callback (`/api/webhooks/paymob`) and reconciliation never consult the flag:
 *   a payment authorised a minute before the switch still settles.
 *
 * And adds the admin-only sandbox: while the keys are **test** keys, only a
 * signed-in admin is offered the rail (checked on the server by the checkout
 * action and the intent route, not merely hidden). Customers see cash on
 * delivery until live keys are in place. With live keys, everyone may pay.
 *
 * `server-only` makes a stray client import a build error: the secret key can
 * create and refund payments, the API key can read every transaction, and the
 * HMAC secret is what authenticates callbacks.
 */

/** Paymob Egypt. Test and live share it; the keys decide the mode. */
export const PAYMOB_BASE_URL = "https://accept.paymob.com";

export type PaymobMode = "test" | "live";

export interface PaymobConfig {
  mode: PaymobMode;
  secretKey: string;
  publicKey: string;
  hmacSecret: string;
  apiKey: string;
  /** Integration ids, in the order offered: card first, then wallet. */
  integrationIds: number[];
}

/** `…_test_…` / `…_live_…` in the key itself. `null` when neither. */
function modeOf(key: string | undefined): PaymobMode | null {
  if (!key) return null;
  if (key.includes("_test_")) return "test";
  if (key.includes("_live_")) return "live";
  return null;
}

function integrationId(raw: string | undefined): number | null {
  const value = raw?.trim();
  if (!value || !/^\d{1,12}$/.test(value)) return null;
  return Number(value);
}

let warned = false;

/**
 * The full configuration, or `null` when any part is missing or inconsistent.
 *
 * Refuses — and says why, once, without printing a key — when the secret and
 * public keys are from different modes. A live public key beside a test secret
 * (or the reverse) is the classic activation mistake, and it fails in front of a
 * customer rather than in a log.
 */
export function getPaymobConfig(): PaymobConfig | null {
  const secretKey = process.env.PAYMOB_SECRET_KEY?.trim() ?? "";
  const publicKey = process.env.PAYMOB_PUBLIC_KEY?.trim() ?? "";
  const hmacSecret = process.env.PAYMOB_HMAC_SECRET?.trim() ?? "";
  const apiKey = process.env.PAYMOB_API_KEY?.trim() ?? "";
  const integrationIds = [
    integrationId(process.env.PAYMOB_INTEGRATION_ID_CARD),
    integrationId(process.env.PAYMOB_INTEGRATION_ID_WALLET),
  ].filter((id): id is number => id !== null);

  if (!secretKey || !publicKey || !hmacSecret || !apiKey || integrationIds.length === 0) {
    return null;
  }

  const secretMode = modeOf(secretKey);
  const publicMode = modeOf(publicKey);

  if (!secretMode || secretMode !== publicMode) {
    if (!warned) {
      warned = true;
      console.error(
        `[paymob] key modes disagree or are unreadable (secret: ${secretMode ?? "unknown"}, ` +
          `public: ${publicMode ?? "unknown"}). Online payments stay off.`,
      );
    }
    return null;
  }

  return { mode: secretMode, secretKey, publicKey, hmacSecret, apiKey, integrationIds };
}

/** The HMAC secret alone — what the callback needs even when the rail is off. */
export function getPaymobHmacSecret(): string | null {
  return process.env.PAYMOB_HMAC_SECRET?.trim() || null;
}

/** Whether the house has switched online payments on. Off unless explicit. */
export function isPaymobPaymentEnabled(): boolean {
  const flag = process.env.PAYMOB_PAYMENT_ENABLED?.trim().toLowerCase();
  return flag === "true" || flag === "1";
}

/**
 * The rail's state: `off`, `test` (admins only), or `live` (everyone).
 *
 * Asked by the checkout page, the checkout action and the intent route — the
 * three places that decide whether a card may be charged — so none of them can
 * check configuration and forget activation.
 */
export function paymentRail(): "off" | PaymobMode {
  if (!isPaymobPaymentEnabled()) return "off";
  return getPaymobConfig()?.mode ?? "off";
}

/** Whether *this* visitor may pay online. `isAdmin` must come from the server. */
export function canPayOnline(isAdmin: boolean): boolean {
  const rail = paymentRail();
  return rail === "live" || (rail === "test" && isAdmin);
}
