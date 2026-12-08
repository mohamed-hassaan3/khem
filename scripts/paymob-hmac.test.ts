import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import {
  TRANSACTION_HMAC_FIELDS,
  computeTransactionHmac,
  transactionHmacMessage,
  verifyTransactionHmac,
} from "../src/lib/paymob/hmac";

/**
 * Paymob's own worked example (official integration guide,
 * references/hmac-verification.md). The concatenated string is quoted verbatim
 * from Paymob; reproducing it exactly is what proves the field order.
 */
const PAYMOB_EXAMPLE_OBJ = {
  amount_cents: 100,
  created_at: "2020-03-25T18:39:44.719228",
  currency: "EGP",
  error_occured: false,
  has_parent_transaction: false,
  id: 2556706,
  integration_id: 6741,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 4778239, merchant_order_id: "ignored-not-signed" },
  owner: 4705,
  pending: false,
  source_data: { pan: "2346", sub_type: "MasterCard", type: "card" },
  success: true,
  // Unsigned extras a real payload carries; they must not affect the digest.
  data: { message: "Approved" },
};

const PAYMOB_EXAMPLE_STRING =
  "1002020-03-25T18:39:44.719228EGPfalsefalse25567066741truefalsefalsefalsetruefalse47782394705false2346MasterCardcardtrue";

const SECRET = "test-hmac-secret-not-real";

test("reproduces Paymob's documented concatenation exactly", () => {
  assert.equal(transactionHmacMessage(PAYMOB_EXAMPLE_OBJ), PAYMOB_EXAMPLE_STRING);
});

test("signs with HMAC-SHA512, lowercase hex", () => {
  const expected = createHmac("sha512", SECRET).update(PAYMOB_EXAMPLE_STRING).digest("hex");
  assert.equal(computeTransactionHmac(PAYMOB_EXAMPLE_OBJ, SECRET), expected);
  assert.match(expected, /^[0-9a-f]{128}$/);
});

test("a genuine signature verifies (any case of hex)", () => {
  const hmac = computeTransactionHmac(PAYMOB_EXAMPLE_OBJ, SECRET);
  assert.deepEqual(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, hmac, SECRET), { ok: true, nullRendering: null });
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, hmac.toUpperCase(), SECRET).ok, true);
});

test("tampering with any one of the 20 signed fields fails", () => {
  const hmac = computeTransactionHmac(PAYMOB_EXAMPLE_OBJ, SECRET);
  for (const field of TRANSACTION_HMAC_FIELDS) {
    const forged = structuredClone(PAYMOB_EXAMPLE_OBJ) as Record<string, unknown>;
    const [head, tail] = field.split(".");
    if (tail) {
      const inner = forged[head] as Record<string, unknown>;
      inner[tail] = typeof inner[tail] === "number" ? (inner[tail] as number) + 1 : `${String(inner[tail])}x`;
    } else {
      const value = forged[head];
      forged[head] =
        typeof value === "boolean" ? !value : typeof value === "number" ? value + 1 : `${String(value)}x`;
    }
    assert.equal(verifyTransactionHmac(forged, hmac, SECRET).ok, false, `tampered ${field} still verified`);
  }
});

test("unsigned fields may change without breaking the signature", () => {
  const hmac = computeTransactionHmac(PAYMOB_EXAMPLE_OBJ, SECRET);
  const changed = { ...PAYMOB_EXAMPLE_OBJ, data: { message: "anything" }, order: { ...PAYMOB_EXAMPLE_OBJ.order, merchant_order_id: "x" } };
  assert.equal(verifyTransactionHmac(changed, hmac, SECRET).ok, true);
});

test("wrong secret, missing, empty, short, non-hex or padded digests all fail", () => {
  const hmac = computeTransactionHmac(PAYMOB_EXAMPLE_OBJ, SECRET);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, hmac, "other-secret").ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, hmac, "").ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, hmac, undefined).ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, undefined, SECRET).ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, "", SECRET).ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, hmac.slice(0, 64), SECRET).ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, `${hmac.slice(0, 127)}z`, SECRET).ok, false);
  assert.equal(verifyTransactionHmac(PAYMOB_EXAMPLE_OBJ, `${hmac}00`, SECRET).ok, false);
});

test("null fields: either documented-ambiguous rendering verifies, and is reported", () => {
  const wallet = structuredClone(PAYMOB_EXAMPLE_OBJ) as Record<string, unknown>;
  wallet.source_data = { pan: null, sub_type: "wallet", type: "wallet" };

  const asEmpty = computeTransactionHmac(wallet, SECRET, "");
  const asNull = computeTransactionHmac(wallet, SECRET, "null");
  assert.notEqual(asEmpty, asNull);

  assert.deepEqual(verifyTransactionHmac(wallet, asEmpty, SECRET), { ok: true, nullRendering: "" });
  assert.deepEqual(verifyTransactionHmac(wallet, asNull, SECRET), { ok: true, nullRendering: "null" });
  assert.equal(verifyTransactionHmac(wallet, computeTransactionHmac(wallet, "other", "null"), SECRET).ok, false);
});

test("non-scalar values in signed fields can never verify", () => {
  const odd = { ...PAYMOB_EXAMPLE_OBJ, amount_cents: { nested: 1 } };
  const hmacOfString = createHmac("sha512", SECRET).update(PAYMOB_EXAMPLE_STRING).digest("hex");
  assert.equal(verifyTransactionHmac(odd, hmacOfString, SECRET).ok, false);
});
