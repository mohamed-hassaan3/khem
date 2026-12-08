import assert from "node:assert/strict";
import test from "node:test";

import { classifyTransaction, orderIdFromReference } from "../src/lib/paymob/outcome";

const base = { success: true, pending: false };

test("a clean successful payment is paid", () => {
  assert.equal(classifyTransaction(base), "paid");
});

test("pending is never paid (kiosk, async methods)", () => {
  assert.equal(classifyTransaction({ ...base, pending: true }), "pending");
});

test("a decline or error is failed", () => {
  assert.equal(classifyTransaction({ ...base, success: false }), "failed");
  assert.equal(classifyTransaction({ ...base, error_occured: true }), "failed");
});

test("a child transaction (refund/void/capture) never pays an order", () => {
  assert.equal(classifyTransaction({ ...base, has_parent_transaction: true }), "failed");
});

test("refunds and voids win over success", () => {
  assert.equal(classifyTransaction({ ...base, is_refunded: true }), "refunded");
  assert.equal(classifyTransaction({ ...base, is_refund: true, has_parent_transaction: true }), "refunded");
  assert.equal(classifyTransaction({ ...base, is_voided: true }), "voided");
  assert.equal(classifyTransaction({ ...base, is_void: true }), "voided");
});

test("our reference is <order uuid>.<attempt>", () => {
  const id = "3f2b8c1e-9a4d-4c7e-b1f0-2d6e8a9c0b13";
  assert.equal(orderIdFromReference(`${id}.lz8k2a`), id);
  assert.equal(orderIdFromReference(id), id);
});

test("anything else is not ours", () => {
  for (const reference of [
    null,
    undefined,
    "",
    "KHEM-2026-1043",
    "not-a-uuid.123",
    "3f2b8c1e-9a4d-4c7e-b1f0-2d6e8a9c0b13x.1",
    "3f2b8c1e-9a4d-4c7e-b1f0-2d6e8a9c0b1",
    "' or 1=1 --",
  ]) {
    assert.equal(orderIdFromReference(reference), null, `accepted ${String(reference)}`);
  }
});
