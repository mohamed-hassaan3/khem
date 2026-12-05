"use client";

import { Plus, ShoppingBag } from "lucide-react";

import { interpolate } from "@/src/lib/i18n/interpolate";
import { useCartDrawer } from "@/src/providers/cart-drawer-provider";
import { useCart } from "@/src/providers/cart-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * The bag control on a product card — §9's replacement for the words "Add to
 * Cart".
 *
 * ## It no longer positions itself
 *
 * This used to be `absolute end-5 top-5`, and every surface that printed a card
 * had to wrap it in a `relative` div and overlay this on top — because
 * `<ProductCard>` was one big `<a>`, and a `<button>` cannot live inside an
 * anchor. Three grids and the home page each carried that wrapper, and
 * `<RelatedProducts>` carried none, which is why a product in the related rail
 * could not be added to the bag at all.
 *
 * The cards now use a stretched link instead (see `<ProductCard>`), so this is
 * a genuine sibling of the anchor and the card can simply place it. Position is
 * the card's business; this renders a button and nothing else.
 *
 * ## 44px
 *
 * Up from 36. The old size was below the touch-target floor, on the one control
 * in the catalogue that a phone user is most likely to aim at.
 *
 * Adding opens the cart panel: the confirmation *is* the panel, which is why
 * there is no transient "Added" state here.
 */

export interface AddToBagButtonProps {
  productId: string;
  /** Interpolated into the accessible label — the button shows no text. */
  name: string;
  /** Stock. Caps the quantity and disables the control at zero. */
  inventory: number;
  /**
   * `round`: the Stage 2 card's "+" on the photograph — a 36px ivory disc
   * whose 44px hit area extends past the disc. `square` is the original bag
   * icon box, still used where a card has no image to sit on.
   *
   * `frosted`: product card v2. Frosted glass so the photograph shows through.
   * A round "+" on touch screens; on a device that can hover, from `md`, a
   * small "Add +" pill (the card decides when it rises into view). The 44px
   * hit area is kept in both shapes.
   */
  variant?: "square" | "round" | "frosted";
}

export default function AddToBagButton({
  productId,
  name,
  inventory,
  variant = "square",
}: AddToBagButtonProps) {
  const dict = useDictionary();
  const { addLine } = useCart();
  const { open } = useCartDrawer();

  const isSoldOut = inventory === 0;

  return (
    /*
     * The two guards stay even though the button is now a sibling of the card's
     * anchor rather than nested inside it. They cost nothing, and they are what
     * keeps "add to bag" from also navigating if a card is ever restructured to
     * wrap this slot again. Adding from a grid must never leave the grid.
     */
    <button
      type="button"
      disabled={isSoldOut}
      aria-label={interpolate(
        isSoldOut ? dict.collections.soldOut : dict.collections.addToBag,
        { name },
      )}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isSoldOut) return;
        addLine(productId, 1, inventory);
        open();
      }}
      /*
       * Ground-relative: the chip is a veil over whatever the card sits on, so
       * it reads on an obsidian editorial grid and on an ivory shop grid
       * without the button being told which it is on. `bg-white/10` and
       * `bg-background/70` could only ever be right on one of them.
       */
      className={
        variant === "frosted"
          ? `group grid min-h-11 min-w-11 shrink-0 cursor-pointer place-items-center focus-visible:outline-none ${
              isSoldOut ? "pointer-events-none opacity-40" : ""
            }`
          : variant === "round"
          ? `group grid size-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-none ${
              isSoldOut ? "pointer-events-none opacity-40" : ""
            }`
          : `group grid size-11 shrink-0 cursor-pointer place-items-center rounded-sm border border-ground-border bg-ground-bg/70 transition-colors duration-300 ease-out hover:border-gold focus-visible:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              isSoldOut ? "pointer-events-none opacity-40" : ""
            }`
      }
    >
      {variant === "frosted" ? (
        <span className="frost-control inline-flex size-8 items-center justify-center gap-2 rounded-full group-hover:bg-ivory/55 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-gold can-hover:md:w-auto can-hover:md:px-3.5 can-hover:md:group-hover:border-transparent can-hover:md:group-hover:bg-ink/72 can-hover:md:group-hover:text-ivory motion-reduce:transition-none">
          <span
            aria-hidden="true"
            className="hidden text-[9.5px] uppercase leading-none tracking-[0.22em] can-hover:md:inline"
          >
            {dict.collections.card.add}
          </span>
          <Plus size={15} strokeWidth={1.4} aria-hidden="true" />
        </span>
      ) : variant === "round" ? (
        <span className="grid size-9 place-items-center rounded-full bg-ivory/94 text-ink shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-[transform,background-color] duration-300 ease-out group-hover:bg-ivory group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-gold motion-reduce:transition-none">
          <Plus size={16} strokeWidth={1.4} aria-hidden="true" />
        </span>
      ) : (
        <ShoppingBag
          size={16}
          strokeWidth={1.25}
          aria-hidden="true"
          className="text-ground-muted transition-colors duration-300 ease-out group-hover:text-ground-accent"
        />
      )}
    </button>
  );
}
