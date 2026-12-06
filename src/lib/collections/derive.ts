/**
 * The derivations behind the collection editions
 * (`prompts/collection-pages-journeys.md`, decision 4).
 *
 * Every band on a collection page is computed from data the catalogue already
 * holds — no table was added for Phase 3. These are pure functions so each rule
 * has a test (`scripts/collection-derive.test.ts`), and so a page that has
 * nothing for a band gets an empty result and simply leaves the band out.
 */

import { unitPriceInCents } from "@/src/lib/pricing";
import { accordKey } from "@/src/lib/product-card";
import type { ProductCardData } from "@/src/types/catalog";
import type { Ingredient } from "@/src/types/content";

/**
 * The notes a collection is made of, most frequent first — the ticker.
 *
 * Counted across every tier of every product's pyramid, case-insensitively;
 * ties keep the order the notes first appear in (catalogue order, top → base),
 * so the line is stable from one render to the next. The first spelling seen
 * is the one printed.
 */
export function frequentNotes(
  products: readonly Pick<ProductCardData, "topNotes" | "heartNotes" | "baseNotes">[],
  limit = 12,
): string[] {
  const counts = new Map<string, { label: string; count: number; first: number }>();
  let index = 0;
  for (const product of products) {
    for (const note of [...product.topNotes, ...product.heartNotes, ...product.baseNotes]) {
      const label = note.trim();
      if (!label) continue;
      const key = label.toLowerCase();
      const seen = counts.get(key);
      if (seen) seen.count += 1;
      else counts.set(key, { label, count: 1, first: index });
      index += 1;
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.first - b.first)
    .slice(0, limit)
    .map((entry) => entry.label);
}

/**
 * The materials a page's posters show: library ingredients used by at least
 * one of the page's products (`IngredientUsage`), in the library's own order.
 * Only ingredients with a photograph — a poster is a photograph.
 */
export function postersFor(
  ingredients: readonly Ingredient[],
  productSlugs: readonly string[],
  limit = 6,
): Ingredient[] {
  const slugs = new Set(productSlugs);
  return ingredients
    .filter((ingredient) => ingredient.image.url && ingredient.usedIn.some((use) => slugs.has(use.slug)))
    .slice(0, limit);
}

/**
 * The products a page puts in the spotlight: the house's chosen products
 * first, then best sellers, then catalogue order; in-stock before sold out.
 * Never the same product twice.
 */
export function spotlightPicks<T extends Pick<ProductCardData, "id" | "slug" | "isBestseller" | "inventory">>(
  products: readonly T[],
  count: number,
  /** Slugs the house chose for this page, in order; they lead while in stock. */
  preferred: readonly string[] = [],
): T[] {
  const rank = (product: T) => {
    const at = preferred.indexOf(product.slug);
    return at === -1 ? preferred.length : at;
  };
  return products
    .map((product, index) => ({ product, index }))
    .sort(
      (a, b) =>
        Number(b.product.inventory > 0) - Number(a.product.inventory > 0) ||
        rank(a.product) - rank(b.product) ||
        Number(b.product.isBestseller) - Number(a.product.isBestseller) ||
        a.index - b.index,
    )
    .slice(0, count)
    .map((entry) => entry.product);
}

/** One accord, made three ways: the Eau de Parfum and the mists sharing its name. */
export interface Accord<T> {
  key: string;
  perfume: T;
  bodyMist: T | null;
  hairMist: T | null;
}

/**
 * Pair each perfume with the Body Mist and Hair Mist that share its name —
 * the decision-6 rule (exact, trimmed, case-insensitive). Perfumes keep their
 * order; a perfume with no mist is left out, because a ritual of one is not a
 * ritual.
 */
export function accordsFor<T extends Pick<ProductCardData, "name" | "productType">>(
  perfumes: readonly T[],
  mists: readonly T[],
): Accord<T>[] {
  const byKey = new Map<string, { bodyMist: T | null; hairMist: T | null }>();
  for (const mist of mists) {
    const key = accordKey(mist.name);
    const entry = byKey.get(key) ?? { bodyMist: null, hairMist: null };
    if (mist.productType === "BODY_MIST" && !entry.bodyMist) entry.bodyMist = mist;
    if (mist.productType === "HAIR_MIST" && !entry.hairMist) entry.hairMist = mist;
    byKey.set(key, entry);
  }
  const seen = new Set<string>();
  return perfumes.flatMap((perfume) => {
    const key = accordKey(perfume.name);
    const pair = byKey.get(key);
    if (!pair || seen.has(key) || (!pair.bodyMist && !pair.hairMist)) return [];
    seen.add(key);
    return [{ key, perfume, ...pair }];
  });
}

/** The three figures under an opener's lede. */
export interface EditionMeta {
  count: number;
  /** The flacon size when every product shares one, else `null`. */
  volumeMl: number | null;
  /** The lowest price on the page (campaign price where one runs). */
  fromInCents: number | null;
}

export function editionMeta(
  products: readonly Pick<ProductCardData, "volumeMl" | "priceInCents" | "promotion">[],
): EditionMeta {
  const volumes = new Set(products.map((product) => product.volumeMl));
  const [only] = volumes;
  const prices = products.map((product) => unitPriceInCents(product));
  return {
    count: products.length,
    volumeMl: volumes.size === 1 && typeof only === "number" ? only : null,
    fromInCents: prices.length > 0 ? Math.min(...prices) : null,
  };
}

/**
 * The sets that carry a collection: a set whose name, line or contents name
 * the collection ("The Noir Initiation", "The Noir chapter, sealed in wax").
 */
export function setsNaming<T extends Pick<ProductCardData, "name" | "subtitle" | "includes">>(
  sets: readonly T[],
  collectionName: string,
): T[] {
  const needle = collectionName.trim().toLowerCase();
  if (!needle) return [];
  return sets.filter((set) =>
    [set.name, set.subtitle ?? "", ...set.includes].some((text) => text.toLowerCase().includes(needle)),
  );
}

/**
 * The one campaign labelling a shelf, if there is exactly one — counted from
 * the products on it, so a line never advertises a campaign nothing on the
 * page is part of. (Moved from `<CollectionView>`, which still uses it.)
 */
export function singleCampaign(
  products: readonly Pick<ProductCardData, "promotion">[],
): { label: string; count: number } | null {
  const labels = new Map<string, number>();
  for (const product of products) {
    const label = product.promotion?.label;
    if (label) labels.set(label, (labels.get(label) ?? 0) + 1);
  }
  if (labels.size !== 1) return null;
  const [[label, count]] = [...labels];
  return { label, count };
}

/** I, II, III … for chapter numbers (1-based); beyond 20, the digits. */
export function roman(n: number): string {
  const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
  return numerals[n - 1] ?? String(n);
}
