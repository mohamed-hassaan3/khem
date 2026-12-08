/**
 * Paymob's callback signature — the one thing standing between a public URL and
 * "mark this order paid".
 *
 * Paymob signs every transaction-processed callback with HMAC-SHA512, keyed by
 * the merchant's HMAC secret (Dashboard → Settings → API Keys), over twenty
 * fields of `body.obj` concatenated **with no separator, in a fixed order**, and
 * sends the lowercase hex digest as the `hmac` query parameter. Source: Paymob's
 * official integration guide, `references/hmac-verification.md`
 * (github.com/PaymobAccept/Paymob-AI-Integration-Skill), mirroring
 * developers.paymob.com → Webhook callbacks and HMAC.
 *
 * Pure and dependency-free on purpose (only `node:crypto`), so it is unit-tested
 * directly against Paymob's worked example in `scripts/paymob-hmac.test.ts`.
 * It is never imported by client code.
 *
 * ## Nulls
 *
 * Paymob does not document how a `null` field (e.g. `source_data.pan` on some
 * wallet callbacks) is stringified, and languages disagree (`""`, `"null"`).
 * Verification therefore accepts either rendering, and reports which one
 * matched so it can be pinned after the first real callback of each kind.
 * This widens nothing: both candidates are still keyed by the secret, so a
 * forger without the secret matches neither.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

/** The documented order. Changing it breaks every verification — on purpose. */
export const TRANSACTION_HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

export type NullRendering = "" | "null";

/** A SHA-512 digest in hex: exactly 128 hex characters. */
const DIGEST_PATTERN = /^[0-9a-f]{128}$/;

/** `obj.order.id` style lookup. Returns `undefined` for a missing path. */
function read(obj: unknown, path: string): unknown {
  let node: unknown = obj;
  for (const key of path.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  return node;
}

/**
 * One value as Paymob concatenates it: booleans as `true`/`false`, numbers in
 * their plain form, strings exactly as received (no trimming, no date
 * reformatting). Objects and arrays never appear in the signed list; if one
 * does, it is not a payload we understand, and it renders as something no
 * genuine digest can match.
 */
function render(value: unknown, nullAs: NullRendering): string {
  if (value === null || value === undefined) return nullAs;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "\u0000invalid";
  if (typeof value === "string") return value;
  return "\u0000invalid";
}

/** The exact string Paymob signs, for a given null rendering. */
export function transactionHmacMessage(obj: unknown, nullAs: NullRendering = ""): string {
  return TRANSACTION_HMAC_FIELDS.map((field) => render(read(obj, field), nullAs)).join("");
}

/** Lowercase hex HMAC-SHA512 of the signed string. */
export function computeTransactionHmac(
  obj: unknown,
  secret: string,
  nullAs: NullRendering = "",
): string {
  return createHmac("sha512", secret).update(transactionHmacMessage(obj, nullAs), "utf8").digest("hex");
}

/** Whether any signed field is null/missing — only then do the renderings differ. */
function hasNullField(obj: unknown): boolean {
  return TRANSACTION_HMAC_FIELDS.some((field) => {
    const value = read(obj, field);
    return value === null || value === undefined;
  });
}

/** Constant-time comparison of two lowercase hex digests of equal length. */
function digestsEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

export type HmacResult =
  | { ok: true; nullRendering: NullRendering | null }
  | { ok: false };

/**
 * Verify a transaction callback.
 *
 * A missing, empty, wrong-length or non-hex `received` value, or an empty
 * secret, is a mismatch — never an exception, never a pass.
 */
export function verifyTransactionHmac(
  obj: unknown,
  received: string | null | undefined,
  secret: string | null | undefined,
): HmacResult {
  if (!secret) return { ok: false };
  if (typeof received !== "string") return { ok: false };

  const digest = received.trim().toLowerCase();
  if (!DIGEST_PATTERN.test(digest)) return { ok: false };

  if (digestsEqual(computeTransactionHmac(obj, secret, ""), digest)) {
    return { ok: true, nullRendering: hasNullField(obj) ? "" : null };
  }

  if (hasNullField(obj) && digestsEqual(computeTransactionHmac(obj, secret, "null"), digest)) {
    return { ok: true, nullRendering: "null" };
  }

  return { ok: false };
}
