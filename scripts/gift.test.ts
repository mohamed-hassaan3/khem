/**
 * Gift cards (prompts/gift-wrap-message.md): the shared rules in
 * `src/lib/gift.ts` and the checkout boundary in `src/schemas/checkout.ts`.
 *
 * Run: npx tsx --conditions=react-server --test scripts/gift.test.ts
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  GIFT_MESSAGE_MAX,
  cleanGiftMessage,
  cleanGiftRecipient,
  fitGiftsToLines,
  giftsForSettings,
  isGiftingOffered,
  isStoredGiftCard,
  isValidGiftText,
  type GiftCard,
} from "../src/lib/gift";
import { checkoutSchema } from "../src/schemas/checkout";

const card = (id: string, productId: string): GiftCard => ({
  id,
  productId,
  recipient: "",
  message: "Happy Eid",
});

test("message: control characters go, line breaks stay, four lines at most", () => {
  assert.equal(cleanGiftMessage("  Hello\u0007\r\nworld  "), "Hello\nworld");
  assert.equal(cleanGiftMessage("1\n2\n3\n4\n5\n6"), "1\n2\n3\n4");
});

test("recipient: one line, spaces collapsed", () => {
  assert.equal(cleanGiftRecipient("  سارة \n  أحمد "), "سارة أحمد");
});

test("text limits count characters, Arabic included", () => {
  assert.equal(isValidGiftText("كل عام وأنتِ بخير", "سارة"), true);
  // Empty message = wrapped, no card (0102) — and then no name either.
  assert.equal(isValidGiftText("", ""), true);
  assert.equal(isValidGiftText("", "x"), false);
  assert.equal(isValidGiftText("a".repeat(GIFT_MESSAGE_MAX), ""), true);
  assert.equal(isValidGiftText("a".repeat(GIFT_MESSAGE_MAX + 1), ""), false);
  assert.equal(isValidGiftText("ok", "x".repeat(41)), false);
});

test("stored cards are validated like the bag", () => {
  assert.equal(isStoredGiftCard(card("a", "p1")), true);
  assert.equal(isStoredGiftCard({ ...card("a", "p1"), message: "" }), true);
  assert.equal(isStoredGiftCard({ ...card("a", "p1"), message: "", recipient: "x" }), false);
  assert.equal(isStoredGiftCard({ id: "a", productId: "p1" }), false);
  assert.equal(isStoredGiftCard("<script>"), false);
});

test("cards never outnumber bottles, and follow their line out of the bag", () => {
  const gifts = [card("a", "p1"), card("b", "p1"), card("c", "p1"), card("d", "p2")];
  const fitted = fitGiftsToLines(gifts, [{ productId: "p1", quantity: 2 }]);
  assert.deepEqual(fitted.map((g) => g.id), ["a", "b"]);
});

const order = {
  customerName: "Test",
  customerEmail: "test@example.com",
  customerPhone: "+201000000000",
  paymentMethod: "CASH",
  locale: "ar",
  line1: "1 Street",
  city: "Cairo",
  state: "Cairo",
  country: "مصر",
  items: [{ productId: "p1", quantity: 2 }],
};

test("checkout: gifts are optional, and cash stays allowed with them", () => {
  const without = checkoutSchema.safeParse(order);
  assert.equal(without.success, true);
  if (without.success) assert.deepEqual(without.data.gifts, []);

  const withGift = checkoutSchema.safeParse({
    ...order,
    gifts: [{ productId: "p1", recipient: " سارة ", message: "كل عام وأنتِ بخير\u0007" }],
  });
  assert.equal(withGift.success, true);
  if (withGift.success) {
    assert.equal(withGift.data.paymentMethod, "CASH");
    assert.equal(withGift.data.gifts[0]?.recipient, "سارة");
    assert.equal(withGift.data.gifts[0]?.message, "كل عام وأنتِ بخير");
  }
});

test("checkout: more cards than bottles, or a card for another product, is refused", () => {
  const tooMany = checkoutSchema.safeParse({
    ...order,
    gifts: ["a", "b", "c"].map((m) => ({ productId: "p1", message: m })),
  });
  assert.equal(tooMany.success, false);

  const stranger = checkoutSchema.safeParse({
    ...order,
    gifts: [{ productId: "p9", message: "hello" }],
  });
  assert.equal(stranger.success, false);

});

test("checkout: a blank message is a wrapped gift with no card, and drops the name", () => {
  const wrapOnly = checkoutSchema.safeParse({
    ...order,
    gifts: [{ productId: "p1", recipient: "سارة", message: "   " }],
  });
  assert.equal(wrapOnly.success, true);
  if (wrapOnly.success) {
    assert.equal(wrapOnly.data.gifts[0]?.message, "");
    assert.equal(wrapOnly.data.gifts[0]?.recipient, "");
  }
});

test("switches: the storefront treats gifts exactly as place_order() will (0104)", () => {
  const gifts = [
    { id: "a", productId: "p1", recipient: "سارة", message: "مع حبي" },
    { id: "b", productId: "p1", recipient: "", message: "" },
  ];
  const ids = (s: { cards: boolean; wrap: boolean }) =>
    giftsForSettings(gifts, s).map((g) => `${g.id}:${g.message || "wrap"}`);

  assert.deepEqual(ids({ cards: true, wrap: true }), ["a:مع حبي", "b:wrap"]);
  // Cards off: the card's text goes, both gifts are wrap-only.
  assert.deepEqual(ids({ cards: false, wrap: true }), ["a:wrap", "b:wrap"]);
  // Wrap off: the card stays, the wrap-only gift is nothing and drops out.
  assert.deepEqual(ids({ cards: true, wrap: false }), ["a:مع حبي"]);
  assert.deepEqual(ids({ cards: false, wrap: false }), []);
  assert.equal(isGiftingOffered({ cards: false, wrap: false }), false);
});
