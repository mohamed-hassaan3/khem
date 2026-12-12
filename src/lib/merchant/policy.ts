/**
 * The house's delivery-time and returns terms, as structured facts.
 *
 * Read by the product structured data (`src/lib/structured-data.ts`) and stated
 * to the visitor by `<DeliveryReturnsNote>`, so the markup and the page say the
 * same thing (prompts/google-merchant-feed.md, D8–D9).
 *
 * ⚠ Keep in step with three other places that state the same terms:
 *
 *  1. the published **Returns & Exchanges** page (`/return-exchange`, a
 *     `legalDocuments` row edited in the admin);
 *  2. the return and shipping policies in **Google Merchant Center**;
 *  3. the delivery-time line in the dictionaries (`product.trust.deliveryTime`).
 *
 * Google ranks Merchant Center settings above page markup, so a disagreement
 * between (2) and this file is resolved in Merchant Center's favour, and the
 * markup is then simply wrong. Change all of them together.
 *
 * The delivery **fee** and free-delivery **minimum** are deliberately not here:
 * they are a stored row (`"DeliverySetting"`, `src/services/delivery.ts`) the
 * checkout charges from, and the markup reads that same row.
 *
 * Pure constants — no React, no server imports — so it is safe on both sides.
 */

import type { CollectionKind } from "@/src/types/catalog";

/** Where the full policy is published. App path, localised by the caller. */
export const RETURN_POLICY_PATH = "/return-exchange";

/** Days from delivery to request a return — "fourteen days" on the policy page. */
export const RETURN_WINDOW_DAYS = 14;

/**
 * What a change-of-mind return costs the customer for return shipping, in
 * piastres. Stated by the owner on 2026-12-12: EGP 80. A damaged, faulty or
 * incorrect item is returned free.
 */
export const CHANGE_OF_MIND_RETURN_SHIPPING_IN_CENTS = 8_000;

/**
 * Collection kinds that cannot be returned at all. "Samples and discovery sets
 * are final sale" (Returns & Exchanges, "Samples And Discovery Sets").
 */
export const FINAL_SALE_KINDS: readonly CollectionKind[] = ["DISCOVERY"];

/** Whether a product of this kind is final sale. */
export function isFinalSale(kind: CollectionKind): boolean {
  return FINAL_SALE_KINDS.includes(kind);
}

/**
 * The longest delivery takes, in days — "3 days", stated by the owner on
 * 2026-12-12. Expressed as a transit window of 1 to this many days; no separate
 * handling time is claimed, because none was stated.
 */
export const DELIVERY_MAX_DAYS = 3;

/** The only country the house sells to (`src/lib/shipping.ts`). */
export const SELLING_COUNTRY = "EG";
