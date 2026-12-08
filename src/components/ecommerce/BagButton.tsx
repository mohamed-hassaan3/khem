"use client";

import { useCartDrawer } from "@/src/providers/cart-drawer-provider";
import { useCart } from "@/src/providers/cart-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * "Add to Bag" with words — the editorial pages' buy button.
 *
 * `<AddToBagButton>` is the card's icon control; a hero or a chapter needs a
 * button that says what it does. Same two calls as the card — `addLine` then
 * open the cart panel, which is the confirmation — so the behaviour is
 * identical wherever a visitor buys from. Sold out, it says so and is disabled.
 */
export interface BagButtonProps {
  productId: string;
  inventory: number;
  /** Defaults to the dictionary's "Add to Bag". */
  label?: string;
  className?: string;
}

export default function BagButton({ productId, inventory, label, className = "" }: BagButtonProps) {
  const dict = useDictionary();
  const { addLine } = useCart();
  const { open } = useCartDrawer();
  const isSoldOut = inventory === 0;

  return (
    <button
      type="button"
      disabled={isSoldOut}
      onClick={() => {
        if (isSoldOut) return;
        addLine(productId, 1, inventory);
        open();
      }}
      className={`btn justify-center disabled:pointer-events-none disabled:opacity-40 ${className}`}
    >
      {isSoldOut ? dict.product.soldOut : (label ?? dict.quickAccess.arrival.addToBag)}
    </button>
  );
}
