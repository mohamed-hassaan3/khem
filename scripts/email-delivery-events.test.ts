import assert from "node:assert/strict";
import test from "node:test";

import { deliveryUpdatesFor, normaliseAddress } from "../src/lib/email/delivery-events";

const at = "2026-12-14T18:08:11.000Z";
const base = {
  email_id: "01a275bd-9cdc-714a-a32c-9c0218958e07",
  created_at: at,
  from: "KHEM <info@khemperfumes.com>",
  subject: "An invitation to KHEM House",
};

test("a bounce records the problem with Resend's short reason", () => {
  const [update, ...rest] = deliveryUpdatesFor({
    type: "email.bounced",
    created_at: at,
    data: { ...base, to: ["Someone@Outlook.com"], bounce: { type: "Permanent", subType: "General", message: "long text" } },
  });
  assert.equal(rest.length, 0);
  assert.deepEqual(update, {
    email: "someone@outlook.com",
    kind: "bounced",
    reason: "Permanent · General",
    subject: "An invitation to KHEM House",
    resendEmailId: base.email_id,
    occurredAt: at,
  });
});

test("suppressed, complained and failed are problems", () => {
  const to = ["a@b.co"];
  assert.equal(deliveryUpdatesFor({ type: "email.suppressed", created_at: at, data: { ...base, to, suppressed: { type: "OnAccountSuppressionList", message: "x" } } })[0]?.kind, "suppressed");
  assert.equal(deliveryUpdatesFor({ type: "email.complained", created_at: at, data: { ...base, to } })[0]?.kind, "complained");
  const failed = deliveryUpdatesFor({ type: "email.failed", created_at: at, data: { ...base, to, failed: { reason: "reached_daily_quota" } } })[0];
  assert.equal(failed?.kind, "failed");
  assert.equal(failed?.reason, "reached_daily_quota");
});

test("a delivery and a suppression removal clear, carrying no subject", () => {
  const delivered = deliveryUpdatesFor({ type: "email.delivered", created_at: at, data: { ...base, to: ["a@b.co"] } })[0];
  assert.equal(delivered?.kind, null);
  assert.equal(delivered?.subject, null);
  const removed = deliveryUpdatesFor({
    type: "suppression.removed",
    created_at: at,
    data: { id: "s1", email: "A@B.co", origin: "bounce", source_id: null, created_at: at },
  });
  assert.deepEqual(removed.map((u) => [u.email, u.kind]), [["a@b.co", null]]);
});

test("events that are not delivery events map to nothing", () => {
  for (const type of ["email.sent", "email.opened", "email.clicked", "contact.created", "domain.updated", "suppression.added", "nope"]) {
    assert.deepEqual(deliveryUpdatesFor({ type, created_at: at, data: { ...base, to: ["a@b.co"] } }), [], type);
  }
  assert.deepEqual(deliveryUpdatesFor(null), []);
  assert.deepEqual(deliveryUpdatesFor("email.bounced"), []);
});

test("no usable time or address means no update", () => {
  assert.deepEqual(deliveryUpdatesFor({ type: "email.bounced", created_at: "yesterday", data: { to: ["a@b.co"] } }), []);
  assert.deepEqual(deliveryUpdatesFor({ type: "email.bounced", created_at: at, data: { ...base, to: ["not an address", 42] } }), []);
});

test("recipients are de-duplicated and capped at five", () => {
  const to = ["x@y.co", "X@Y.CO", ...Array.from({ length: 10 }, (_, i) => `p${i}@y.co`)];
  const updates = deliveryUpdatesFor({ type: "email.bounced", created_at: at, data: { ...base, to } });
  assert.equal(updates.length, 5);
  assert.equal(new Set(updates.map((u) => u.email)).size, 5);
});

test("long fields are trimmed to the database limits", () => {
  const [update] = deliveryUpdatesFor({
    type: "email.failed",
    created_at: at,
    data: { ...base, to: ["a@b.co"], subject: "s".repeat(400), failed: { reason: "r".repeat(400) } },
  });
  assert.equal(update?.subject?.length, 150);
  assert.equal(update?.reason?.length, 200);
});

test("addresses are normalised", () => {
  assert.equal(normaliseAddress("  Mixed@Case.COM "), "mixed@case.com");
  assert.equal(normaliseAddress("KHEM Customer <someone@outlook.com>"), "someone@outlook.com");
  for (const bad of ["", "no-at", "a@b", "a b@c.co", null, 7, "<>"]) {
    assert.equal(normaliseAddress(bad), null, String(bad));
  }
});
