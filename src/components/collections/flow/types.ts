import type { BottleLook, HouseLook } from "@/src/lib/collections/flow-style";
import type { Concentration } from "@/src/types/catalog";
import type { ProductPromotion } from "@/src/types/marketing";

/**
 * One bottle as the collection flows draw it (`prompts/collections-bottle-flow.md`).
 *
 * Plain, serialisable data — built on the server by `toFlowBottles()` and
 * handed to the client islands, which animate it. Every field is a stored
 * value: nothing here is invented for the page.
 */
export interface FlowBottle {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  /** The product's own page (`productHref()`), locale-agnostic. */
  href: string;
  top: string[];
  heart: string[];
  base: string[];
  priceInCents: number;
  promotion: ProductPromotion | null;
  inventory: number;
  volumeMl: number | null;
  concentration: Concentration | null;
  /** The transparent bottle (`"Product"."bottleCutoutUrl"`), untrimmed. */
  cutout: { url: string; alt: string } | null;
  /** The primary photograph — drawn in an arch when there is no cut-out. */
  image: { url: string; alt: string } | null;
  /** Sky, sun, ink, hour and stone — the design with the admin's overrides laid over it. */
  look: BottleLook;
}

/** A fragrance collection as `/collections` presents it. */
export interface FlowHouse {
  slug: string;
  name: string;
  description: string;
  /** The page that represents the collection (`collectionShelfSlug()`). */
  href: string;
  bottles: FlowBottle[];
  /** The lowest unit price in the house, for the "each / from" fact. */
  priceInCents: number | null;
  /** True when every bottle costs the same — the fact then reads "each". */
  uniformPrice: boolean;
  /** The flacon size when every bottle shares it, else null. */
  volumeMl: number | null;
  /** Ground, glow, door — the design with the admin's overrides laid over it. */
  look: HouseLook;
}
