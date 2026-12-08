import type { Product } from "@/src/types/catalog";

/**
 * One new composition, with what the page needs beyond the product row: the
 * name of its collection (the hero's hollow display word) and its stored media
 * — the bottle cut-out and the film — from `getProductStory()`.
 */
export interface ArrivalEntry {
  product: Product;
  collectionName: string | null;
  cutout: { url: string; alt: string } | null;
  filmUrl: string | null;
}
