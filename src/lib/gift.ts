/**
 * Gift cards — "Make it a gift" on the product page (prompts/gift-wrap-message.md).
 *
 * A card rides on one bottle already in the bag: it never adds a price, a line
 * or a unit of its own, and wrapping is complimentary, so nothing that prices
 * an order reads it. The bag holds `{ productId, quantity }` exactly as before;
 * cards are a list beside it.
 *
 * The limits live here once and are enforced three times: in the form, in
 * `checkoutSchema` on the server, and in `place_order()` / the `"OrderGift"`
 * check constraints (0101). Change one, change all three.
 *
 * Pure — no React, no server imports — so client and server share it.
 */

export const GIFT_MESSAGE_MAX = 150;
export const GIFT_RECIPIENT_MAX = 40;
export const GIFT_MESSAGE_MAX_LINES = 4;
/** Cards per order. `place_order()` refuses more. */
export const MAX_GIFT_CARDS = 20;

export interface GiftCard {
  /** Browser-side identity, so a card can be edited or removed. Never sent. */
  id: string;
  productId: string;
  /** Who it is for. Optional; empty means "no name on the card". */
  recipient: string;
  /**
   * What the atelier writes by hand. Empty means a **wrapped gift with no
   * card** (0102) — and then `recipient` is empty too.
   */
  message: string;
}

/** A gift wrapped with no card inside. */
export function isWrapOnly(card: { message: string | null }): boolean {
  return !card.message;
}

/**
 * Card text as the atelier should copy it: control characters removed (line
 * breaks kept), at most {@link GIFT_MESSAGE_MAX_LINES} lines, outer space
 * trimmed. Applied before measuring, so the limits count what is written.
 */
export function cleanGiftMessage(value: string): string {
  return (
    value
      .replace(/\r\n?/g, "\n")
      .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
      .split("\n")
      .slice(0, GIFT_MESSAGE_MAX_LINES)
      .map((line) => line.replace(/\s+$/u, ""))
      .join("\n")
      .trim()
  );
}

/** A recipient name on one line, control characters removed. */
export function cleanGiftRecipient(value: string): string {
  return (
    value
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/**
 * Whether cleaned card text is acceptable. An empty message is a wrapped gift
 * with no card, which carries no name either.
 */
export function isValidGiftText(message: string, recipient: string): boolean {
  if (message.length === 0) return recipient.length === 0;
  return (
    [...message].length <= GIFT_MESSAGE_MAX &&
    [...recipient].length <= GIFT_RECIPIENT_MAX
  );
}

/** Clean both fields together: no card, no name. */
export function cleanGift(card: { recipient: string; message: string }): {
  recipient: string;
  message: string;
} {
  const message = cleanGiftMessage(card.message);
  return { message, recipient: message ? cleanGiftRecipient(card.recipient) : "" };
}

/** Type guard for one persisted card — the blob in `localStorage` is untrusted. */
export function isStoredGiftCard(value: unknown): value is GiftCard {
  if (typeof value !== "object" || value === null) return false;
  const card = value as Record<string, unknown>;
  return (
    typeof card.id === "string" &&
    card.id.length > 0 &&
    card.id.length <= 64 &&
    typeof card.productId === "string" &&
    card.productId.length > 0 &&
    card.productId.length <= 128 &&
    typeof card.recipient === "string" &&
    typeof card.message === "string" &&
    isValidGiftText(card.message, card.recipient)
  );
}

/**
 * Keep at most `quantity` cards per product (newest dropped first), and none
 * for a product no longer in the bag. The single rule every bag mutation
 * passes its cards through.
 */
export function fitGiftsToLines(
  gifts: readonly GiftCard[],
  lines: readonly { productId: string; quantity: number }[],
): GiftCard[] {
  const allowance = new Map(lines.map((line) => [line.productId, line.quantity]));
  const used = new Map<string, number>();
  const kept: GiftCard[] = [];

  for (const card of gifts) {
    const max = allowance.get(card.productId) ?? 0;
    const count = used.get(card.productId) ?? 0;
    if (count < max) {
      kept.push(card);
      used.set(card.productId, count + 1);
    }
  }

  return kept.length > MAX_GIFT_CARDS ? kept.slice(0, MAX_GIFT_CARDS) : kept;
}

/** A fresh browser-side id. */
export function newGiftId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * The house's switches (Admin → Settings → Gifting, 0104). `place_order()`
 * reads the same two columns itself; this copy only decides what the
 * storefront offers and shows.
 */
export interface GiftSettings {
  /** Hand-written cards are offered. */
  cards: boolean;
  /** Gift wrapping is offered. */
  wrap: boolean;
}

/** What a missing or unreadable settings row means: everything on. */
export const DEFAULT_GIFT_SETTINGS: GiftSettings = { cards: true, wrap: true };

/** Whether the house offers any gifting at all. */
export function isGiftingOffered(settings: GiftSettings): boolean {
  return settings.cards || settings.wrap;
}

/**
 * The gifts that still mean something under the current switches — the same
 * rule `place_order()` applies (0104): cards off → every gift is wrap-only;
 * wrap off → a gift without a card is nothing and drops out; both off → none.
 */
export function giftsForSettings<T extends { message: string; recipient: string }>(
  gifts: readonly T[],
  settings: GiftSettings,
): T[] {
  if (!isGiftingOffered(settings)) return [];
  return gifts
    .map((gift) => (settings.cards ? gift : { ...gift, message: "", recipient: "" }))
    .filter((gift) => settings.wrap || gift.message !== "");
}
