import "server-only";

import { z } from "zod";

import { PAYMOB_BASE_URL, type PaymobConfig } from "./server";

/**
 * Paymob's REST calls, each a thin, typed wrapper. Endpoints and auth are taken
 * from Paymob's official Postman collections (github.com/PaymobAccept/
 * API-Postman-Collections: "Intention APIs", "Refund & Void & Capture APIs",
 * "Transaction Inquiry API") — see prompts/paymob-payments.md.
 *
 * Every call has a hard timeout and is never retried here: a retried refund is
 * a double refund. Errors carry Paymob's status and a short reason, never a key.
 */

const TIMEOUT_MS = 10_000;

export class PaymobApiError extends Error {
  constructor(
    readonly operation: string,
    readonly status: number | null,
    detail: string,
  ) {
    super(`[paymob] ${operation} failed${status ? ` (${status})` : ""}: ${detail}`);
    this.name = "PaymobApiError";
  }
}

async function call<T>(
  operation: string,
  path: string,
  init: { method: "GET" | "POST"; headers?: Record<string, string>; body?: unknown },
  schema: z.ZodType<T>,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${PAYMOB_BASE_URL}${path}`, {
      method: init.method,
      headers: { "Content-Type": "application/json", Accept: "application/json", ...init.headers },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (cause) {
    throw new PaymobApiError(operation, null, cause instanceof Error ? cause.name : "network error");
  }

  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON — fall through to the status check with a truncated body.
  }

  if (!response.ok) {
    // Paymob's validation errors are field maps; keep them short and key-free.
    throw new PaymobApiError(operation, response.status, text.slice(0, 300));
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new PaymobApiError(operation, response.status, "unexpected response shape");
  }
  return parsed.data;
}

// ── Intention ────────────────────────────────────────────────────────────────

export interface IntentionInput {
  /** Piastres — `"Order"."totalInCents"`, never a figure from a request. */
  amountCents: number;
  integrationIds: number[];
  /** Our reference; comes back on the callback as `obj.order.merchant_order_id`. */
  specialReference: string;
  itemName: string;
  billing: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    country: string;
  };
  notificationUrl: string;
  redirectionUrl: string;
  expirationSeconds: number;
  extras: Record<string, string>;
}

const intentionResponse = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  intention_order_id: z.union([z.string(), z.number()]).transform(String).nullable().optional(),
  client_secret: z.string().min(8),
});

export type Intention = z.infer<typeof intentionResponse>;

export function createIntention(config: PaymobConfig, input: IntentionInput): Promise<Intention> {
  return call(
    "create intention",
    "/v1/intention/",
    {
      method: "POST",
      headers: { Authorization: `Token ${config.secretKey}` },
      body: {
        amount: input.amountCents,
        currency: "EGP",
        payment_methods: input.integrationIds,
        // One line for the whole order: its total already includes delivery,
        // discounts and credits, so per-product lines could never sum to it.
        items: [{ name: input.itemName, amount: input.amountCents, quantity: 1 }],
        billing_data: {
          first_name: input.billing.firstName,
          last_name: input.billing.lastName,
          email: input.billing.email,
          phone_number: input.billing.phone,
          street: input.billing.street,
          building: "NA",
          floor: "NA",
          apartment: "NA",
          city: input.billing.city,
          state: input.billing.state,
          country: input.billing.country,
        },
        special_reference: input.specialReference,
        notification_url: input.notificationUrl,
        redirection_url: input.redirectionUrl,
        expiration: input.expirationSeconds,
        extras: input.extras,
      },
    },
    intentionResponse,
  );
}

/** Where the customer pays: Paymob's hosted Unified Checkout. */
export function unifiedCheckoutUrl(config: PaymobConfig, clientSecret: string): string {
  const url = new URL("/unifiedcheckout/", PAYMOB_BASE_URL);
  url.searchParams.set("publicKey", config.publicKey);
  url.searchParams.set("clientSecret", clientSecret);
  return url.toString();
}

// ── Transactions (inquiry) ───────────────────────────────────────────────────

/** The signed-callback shape, as far as this application reads it. */
export const transactionSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(String),
  amount_cents: z.number().int(),
  currency: z.string(),
  success: z.boolean(),
  pending: z.boolean(),
  is_refunded: z.boolean().optional().default(false),
  is_voided: z.boolean().optional().default(false),
  is_refund: z.boolean().optional().default(false),
  is_void: z.boolean().optional().default(false),
  has_parent_transaction: z.boolean().optional().default(false),
  error_occured: z.boolean().optional().default(false),
  refunded_amount_cents: z.number().int().optional().nullable(),
  /** Signed (TRANSACTION_HMAC_FIELDS). Says which integration — test or live — took the payment. */
  integration_id: z.union([z.number(), z.string()]).transform(Number).optional().nullable(),
  order: z.object({
    id: z.union([z.number(), z.string()]).transform(String),
    merchant_order_id: z.string().nullable().optional(),
  }),
  source_data: z
    .object({
      type: z.string().nullable().optional(),
      sub_type: z.string().nullable().optional(),
      pan: z.string().nullable().optional(),
    })
    .partial()
    .nullable()
    .optional(),
});

export type PaymobTransaction = z.infer<typeof transactionSchema>;

const tokenResponse = z.object({ token: z.string().min(8) });

/** A short-lived auth token for the inquiry API (from the API key). Not cached. */
async function inquiryToken(config: PaymobConfig): Promise<string> {
  const { token } = await call(
    "auth token",
    "/api/auth/tokens",
    { method: "POST", body: { api_key: config.apiKey } },
    tokenResponse,
  );
  return token;
}

export async function getTransaction(config: PaymobConfig, transactionId: string): Promise<PaymobTransaction> {
  if (!/^\d{1,20}$/.test(transactionId)) {
    throw new PaymobApiError("get transaction", null, "malformed transaction id");
  }
  const token = await inquiryToken(config);
  return call(
    "get transaction",
    `/api/acceptance/transactions/${transactionId}?token=${encodeURIComponent(token)}`,
    { method: "GET" },
    transactionSchema,
  );
}

const orderResponse = z.object({
  id: z.union([z.number(), z.string()]).transform(String),
  transactions: z.array(transactionSchema).optional().default([]),
});

/** Every transaction attempt on a Paymob order (for reconciliation). */
export async function getOrderTransactions(
  config: PaymobConfig,
  paymobOrderId: string,
): Promise<PaymobTransaction[]> {
  if (!/^\d{1,20}$/.test(paymobOrderId)) {
    throw new PaymobApiError("get order", null, "malformed order id");
  }
  const token = await inquiryToken(config);
  const order = await call(
    "get order",
    `/api/ecommerce/orders/${paymobOrderId}?token=${encodeURIComponent(token)}`,
    { method: "GET" },
    orderResponse,
  );
  return order.transactions;
}

// ── Refund / void ────────────────────────────────────────────────────────────

const actionResponse = z.object({}).passthrough();

/** Refund (settled) — `amount_cents` up to the captured amount. */
export async function refundTransaction(
  config: PaymobConfig,
  transactionId: string,
  amountCents: number,
): Promise<void> {
  await call(
    "refund",
    "/api/acceptance/void_refund/refund",
    {
      method: "POST",
      headers: { Authorization: `Token ${config.secretKey}` },
      body: { transaction_id: Number(transactionId), amount_cents: amountCents },
    },
    actionResponse,
  );
}

/** Void (same-day, before settlement). */
export async function voidTransaction(config: PaymobConfig, transactionId: string): Promise<void> {
  await call(
    "void",
    "/api/acceptance/void_refund/void",
    {
      method: "POST",
      headers: { Authorization: `Token ${config.secretKey}` },
      body: { transaction_id: Number(transactionId) },
    },
    actionResponse,
  );
}
