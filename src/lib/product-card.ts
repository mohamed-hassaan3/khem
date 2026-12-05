/**
 * The rules behind product card v2 (`prompts/pdp-materials-story.md`, Stage C)
 * that are worth a test, kept out of the component so they can have one.
 */

import type { ProductType } from "@/src/lib/product-types";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";
import type { CollectionKind, ProductCardData } from "@/src/types/catalog";

/**
 * The collection whose cards print the product's own line on the front.
 *
 * Noir's two extraits are sold on their line ("The compound burned at
 * sunset"); everywhere else that line waits on the back, so the front stays
 * three calm lines. A slug, not a flag, because the owner asked for exactly
 * this one chapter — a second would be a decision, not a data entry.
 */
export const EPIGRAPH_ON_FRONT_COLLECTION = "noir";

/** How many families the front of a card names. The back names them all. */
export const FRONT_FAMILY_LIMIT = 2;

/**
 * The kicker above the name: what the object is.
 *
 * A perfume's collection name says that best ("Signature", "Noir"). A mist's
 * collection is already named for its type, but a set's is not ("Discovery
 * Sets"), so mists and sets state their type — in the visitor's language, from
 * the dictionary — and three products called Onyx Night stay told apart.
 */
export function cardKicker(
  product: Pick<ProductCardData, "productType" | "collectionKind" | "collectionName">,
  labels: {
    productTypes: Record<ProductType, string>;
    collectionKinds: Record<CollectionKind, string>;
  },
): string {
  if (product.collectionKind === "DISCOVERY" || product.collectionKind === "GIFT") {
    return labels.collectionKinds[product.collectionKind];
  }
  if (product.productType === "BODY_MIST" || product.productType === "HAIR_MIST") {
    return labels.productTypes[product.productType];
  }
  return product.collectionName;
}

/** Whether the product's own line (its subtitle) belongs on the card's front. */
export function showsEpigraphOnFront(
  product: Pick<ProductCardData, "collectionSlug" | "subtitle">,
): boolean {
  return (
    product.collectionSlug === EPIGRAPH_ON_FRONT_COLLECTION &&
    Boolean(product.subtitle?.trim())
  );
}

/**
 * The dot colour per family — literal class names, so Tailwind sees them.
 * The tokens live in `globals.css` (`--color-family-*`).
 */
export const FAMILY_DOT_CLASS: Record<ScentProfileSlug, string> = {
  oriental: "bg-family-oriental",
  floral: "bg-family-floral",
  fresh: "bg-family-fresh",
  woody: "bg-family-woody",
  gourmand: "bg-family-gourmand",
};

/** A notes pyramid, already resolved to the visitor's language. */
export interface NotesPyramid {
  top: readonly string[];
  heart: readonly string[];
  base: readonly string[];
}

/** The key an accord is matched on: the name, trimmed, case-insensitive. */
export function accordKey(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * The pyramid a card's back prints.
 *
 * A product's own notes always win. A Body Mist or Hair Mist with none of its
 * own borrows the pyramid of the perfume that shares its name — the accord it
 * is made from (owner, 2026-12-05) — by the same exact, case-insensitive name
 * rule as the perfume page's Wear · Layer · Carry (decision 6). Anything else,
 * or a mist with no namesake perfume, has no pyramid.
 */
export function cardPyramid(
  product: Pick<ProductCardData, "name" | "productType" | "topNotes" | "heartNotes" | "baseNotes">,
  perfumePyramids: ReadonlyMap<string, NotesPyramid>,
): NotesPyramid | null {
  const own: NotesPyramid = {
    top: product.topNotes,
    heart: product.heartNotes,
    base: product.baseNotes,
  };
  if (own.top.length + own.heart.length + own.base.length > 0) return own;
  if (product.productType !== "BODY_MIST" && product.productType !== "HAIR_MIST") return null;
  return perfumePyramids.get(accordKey(product.name)) ?? null;
}
