"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";

import { useIsHydrated } from "@/src/hooks/use-is-hydrated";
import { MAX_QUANTITY_PER_LINE, quantityCeiling } from "@/src/lib/cart";
import {
  MAX_GIFT_CARDS,
  cleanGiftMessage,
  cleanGiftRecipient,
  fitGiftsToLines,
  isStoredGiftCard,
  isValidGiftText,
  newGiftId,
  type GiftCard,
} from "@/src/lib/gift";
import { createPersistentStore } from "@/src/lib/persistent-store";
import {
  CART_STORAGE_KEY,
  GIFT_STORAGE_KEY,
  MAX_STORED_ENTRIES,
  isPositiveInteger,
  isProductId,
} from "@/src/lib/storage";

/**
 * The shopping bag — browser state, persisted to `localStorage`.
 *
 * Lines carry **identity only**: a product id and a quantity, which is exactly
 * what an `OrderItem` row holds (AGENTS.md §9). Names, prices, images, and
 * volumes are never stored — every surface resolves its ids against the catalog
 * projection its page fetched from `src/services/products.ts`, so a price edit
 * moves the total on the next render with nothing to re-sync and no stale money
 * anywhere in the browser.
 *
 * When Clerk and Supabase land, each mutator below becomes a Server Action call
 * (`addToCart`, `updateCartLine`, `removeCartLine`) and no consumer changes.
 */

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CartContextValue {
  lines: readonly CartLine[];
  /** Total units across all lines — what the Nav badge shows. */
  count: number;
  /**
   * `false` until the browser store has been read. Consumers must not render an
   * empty state or a count while it is false; see `useIsHydrated`.
   */
  isHydrated: boolean;
  addLine: (productId: string, quantity?: number, maxQuantity?: number) => void;
  setQuantity: (
    productId: string,
    quantity: number,
    maxQuantity?: number,
  ) => void;
  removeLine: (productId: string) => void;
  clear: () => void;
  /**
   * Gift cards (src/lib/gift.ts), each riding on one unit of a line. Always
   * fitted to the lines: never more cards than bottles, none for a product no
   * longer in the bag.
   */
  gifts: readonly GiftCard[];
  /** Add one bottle carrying a card. `false` when the text or stock refuses it. */
  addGift: (
    productId: string,
    card: { recipient: string; message: string },
    maxQuantity?: number,
  ) => boolean;
  /** Rewrite one card's text. `false` when the text is refused. */
  updateGift: (id: string, card: { recipient: string; message: string }) => boolean;
  /** Remove a card; the bottle stays in the bag as a plain unit. */
  removeGift: (id: string) => void;
}

/** Type guard for the persisted blob — see `src/lib/storage.ts`. */
function isStoredCart(value: unknown): value is CartLine[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_STORED_ENTRIES &&
    value.every(
      (entry: unknown) =>
        typeof entry === "object" &&
        entry !== null &&
        isProductId((entry as CartLine).productId) &&
        isPositiveInteger((entry as CartLine).quantity) &&
        (entry as CartLine).quantity <= MAX_QUANTITY_PER_LINE,
    )
  );
}

const EMPTY_CART: CartLine[] = [];

const cartStore = createPersistentStore(
  CART_STORAGE_KEY,
  isStoredCart,
  EMPTY_CART,
);

function isStoredGifts(value: unknown): value is GiftCard[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_GIFT_CARDS &&
    value.every(isStoredGiftCard)
  );
}

const EMPTY_GIFTS: GiftCard[] = [];

const giftStore = createPersistentStore(GIFT_STORAGE_KEY, isStoredGifts, EMPTY_GIFTS);

/** Re-fit the cards after any change to the lines. */
function syncGifts(): void {
  const lines = cartStore.getSnapshot();
  giftStore.update((previous) => {
    const next = fitGiftsToLines(previous, lines);
    return next.length === previous.length ? previous : next;
  });
}

/*
 * The mutators live outside the component: they close over the module store,
 * not over render state, so they are stable by construction and need neither
 * `useCallback` nor a dependency list.
 */

function removeLine(productId: string): void {
  cartStore.update((previous) => {
    const next = previous.filter((line) => line.productId !== productId);
    return next.length === previous.length ? previous : next;
  });
  syncGifts();
}

function addLine(
  productId: string,
  quantity = 1,
  maxQuantity = MAX_QUANTITY_PER_LINE,
): void {
  const ceiling = quantityCeiling(maxQuantity);
  const requested = Math.max(1, Math.trunc(quantity));

  cartStore.update((previous) => {
    const existing = previous.find((line) => line.productId === productId);

    // A fragrance already in the bag increments rather than opening a second
    // line for the same SKU.
    if (existing) {
      return previous.map((line) =>
        line.productId === productId
          ? { ...line, quantity: Math.min(line.quantity + requested, ceiling) }
          : line,
      );
    }

    if (previous.length >= MAX_STORED_ENTRIES) return previous;

    return [...previous, { productId, quantity: Math.min(requested, ceiling) }];
  });
}

function setQuantity(
  productId: string,
  quantity: number,
  maxQuantity = MAX_QUANTITY_PER_LINE,
): void {
  const next = Math.trunc(quantity);

  // Stepping below one is how a line is removed from the cart page.
  if (next < 1) {
    removeLine(productId);
    return;
  }

  const ceiling = quantityCeiling(maxQuantity);

  cartStore.update((previous) =>
    previous.map((line) =>
      line.productId === productId
        ? { ...line, quantity: Math.min(next, ceiling) }
        : line,
    ),
  );
  syncGifts();
}

function clear(): void {
  cartStore.update((previous) => (previous.length === 0 ? previous : []));
  giftStore.update((previous) => (previous.length === 0 ? previous : []));
}

function cleanCard(card: { recipient: string; message: string }) {
  const message = cleanGiftMessage(card.message);
  const recipient = cleanGiftRecipient(card.recipient);
  return isValidGiftText(message, recipient) ? { message, recipient } : null;
}

function addGift(
  productId: string,
  card: { recipient: string; message: string },
  maxQuantity = MAX_QUANTITY_PER_LINE,
): boolean {
  const text = cleanCard(card);
  if (text === null || giftStore.getSnapshot().length >= MAX_GIFT_CARDS) return false;

  const before =
    cartStore.getSnapshot().find((line) => line.productId === productId)?.quantity ?? 0;
  addLine(productId, 1, maxQuantity);
  const after =
    cartStore.getSnapshot().find((line) => line.productId === productId)?.quantity ?? 0;

  // The bottle did not fit (stock ceiling): a card without a bottle would be
  // trimmed straight away, so refuse it here instead.
  if (after <= before) return false;

  giftStore.update((previous) => [
    ...previous,
    { id: newGiftId(), productId, ...text },
  ]);
  syncGifts();
  return true;
}

function updateGift(id: string, card: { recipient: string; message: string }): boolean {
  const text = cleanCard(card);
  if (text === null) return false;
  giftStore.update((previous) =>
    previous.map((gift) => (gift.id === id ? { ...gift, ...text } : gift)),
  );
  return true;
}

function removeGift(id: string): void {
  giftStore.update((previous) => {
    const next = previous.filter((gift) => gift.id !== id);
    return next.length === previous.length ? previous : next;
  });
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );
  const storedGifts = useSyncExternalStore(
    giftStore.subscribe,
    giftStore.getSnapshot,
    giftStore.getServerSnapshot,
  );
  const isHydrated = useIsHydrated();
  // Fitted on read as well, so a bag changed in another tab never shows a card
  // for a bottle that is gone.
  const gifts = useMemo(() => fitGiftsToLines(storedGifts, lines), [storedGifts, lines]);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      isHydrated,
      addLine,
      setQuantity,
      removeLine,
      clear,
      gifts,
      addGift,
      updateGift,
      removeGift,
    }),
    [lines, isHydrated, gifts],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (context === null) {
    throw new Error("useCart must be used within a <CartProvider>.");
  }

  return context;
}
