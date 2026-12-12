/**
 * What a product's offer *is* right now: the one place the Merchant Center feed
 * and the product page's structured data both read from.
 *
 * Google updates price and stock between feed fetches by crawling the product
 * pages, and disapproves a product when the two disagree. The guarantee that
 * they cannot is structural: neither the feed (`src/lib/merchant/product.ts`)
 * nor `productGraph()` computes a price, an availability or a shipping rate of
 * its own — both call {@link offerFacts}, which reads the same three helpers the
 * buy block and the checkout use (`src/lib/pricing.ts`, `src/lib/cart.ts`).
 *
 * Pure: no React, no server imports.
 */

import { shippingInCents, type DeliveryTerms } from "@/src/lib/cart";
import { listPriceInCents, unitPriceInCents, type PricedProduct } from "@/src/lib/pricing";

export interface OfferInput extends PricedProduct {
  /** Online stock — the counter the buy block disables itself on. */
  inventory: number;
}

export interface OfferFacts {
  /** What one unit costs today — promoted when a campaign runs. Piastres. */
  priceInCents: number;
  /** The price without the campaign — the struck-through figure. Piastres. */
  listPriceInCents: number;
  /** True when a running promotion reduces the price. */
  onSale: boolean;
  /** When the running promotion lapses (ISO), or `null` — open-ended or none. */
  saleEndsAt: string | null;
  inStock: boolean;
  /**
   * Delivery for a one-unit order, by the checkout's own rule: free at or above
   * the stored minimum, the stored fee below it. Piastres.
   */
  shippingInCents: number;
}

export function offerFacts(product: OfferInput, terms: DeliveryTerms): OfferFacts {
  const price = unitPriceInCents(product);
  const list = listPriceInCents(product);
  const onSale = product.promotion !== null && price < list;

  return {
    priceInCents: price,
    listPriceInCents: list,
    onSale,
    saleEndsAt: onSale ? (product.promotion?.endsAt ?? null) : null,
    inStock: product.inventory > 0,
    shippingInCents: shippingInCents(price, terms),
  };
}

/** Piastres → a major-unit decimal string, `147000` → `"1470.00"`. */
export function toMajorUnits(cents: number): string {
  return (cents / 100).toFixed(2);
}
