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

/**
 * A hair or body mist as the mist openings draw it (`prompts/mist-openings.md`):
 * a flow bottle whose notes are its card pyramid, with its own description and
 * the designed colours of its accord.
 */
export interface MistBottle extends FlowBottle {
  description: string;
  /** `accordKey()` — the name the hair mist, body mist and perfume share. */
  accord: string;
  mist: { tint: string; atmos: string; room: string };
}

/** One accord in both forms, for Body Care's Threshold. */
export interface MistPair {
  accord: string;
  name: string;
  hair: MistBottle;
  body: MistBottle;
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
