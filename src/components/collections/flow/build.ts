import "server-only";

import { editionMeta } from "@/src/lib/collections/derive";
import { resolveBottleLook, resolveHouseLook } from "@/src/lib/collections/flow-style";
import type { Locale } from "@/src/lib/i18n/config";
import { unitPriceInCents } from "@/src/lib/pricing";
import { productHref } from "@/src/lib/routes";
import { getBottleCutouts } from "@/src/services/bottle-cutouts";
import type { FlowOverrides } from "@/src/services/collection-flow";
import type { ProductCardData } from "@/src/types/catalog";

import { flowOrderOf, orderByPosition } from "./palettes";
import type { FlowBottle, FlowHouse } from "./types";

/**
 * A house's products in flow order: the admin's position, else the design's,
 * else the incoming (catalogue) order — `orderByPosition()`.
 */
export function orderHouseProducts<T extends { slug: string }>(
  houseSlug: string,
  products: readonly T[],
  overrides: FlowOverrides,
): T[] {
  const positions = new Map<string, number>();
  for (const product of products) {
    const at = overrides.bottles.get(product.slug)?.position;
    if (at !== undefined) positions.set(product.slug, at);
  }
  return orderByPosition(products, flowOrderOf(houseSlug), positions);
}

/**
 * Catalogue rows → the plain bottles the flows animate, in the order given,
 * with each product's cut-out (one query) and look (design + overrides)
 * attached. Server-only: the client islands receive the result as props.
 */
export async function toFlowBottles(
  products: readonly ProductCardData[],
  locale: Locale,
  overrides: FlowOverrides,
): Promise<FlowBottle[]> {
  const cutouts = await getBottleCutouts(
    products.map((product) => product.slug),
    locale,
  );

  return products.map((product) => {
    const cutout = cutouts.get(product.slug);
    const primary = product.primaryImage;
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      subtitle: product.subtitle,
      href: productHref(product),
      top: product.topNotes,
      heart: product.heartNotes,
      base: product.baseNotes,
      priceInCents: product.priceInCents,
      promotion: product.promotion,
      inventory: product.inventory,
      volumeMl: product.volumeMl,
      concentration: product.concentration,
      cutout: cutout ? { url: cutout.url, alt: cutout.alt ?? product.name } : null,
      image: primary ? { url: primary.url, alt: primary.alt } : null,
      look: resolveBottleLook(product.slug, overrides.bottles.get(product.slug)),
    };
  });
}

/** One house for `/collections`: its bottles plus the facts the stage prints. */
export function toFlowHouse(
  collection: { slug: string; name: string; description: string },
  href: string,
  products: readonly ProductCardData[],
  bottles: FlowBottle[],
  overrides: FlowOverrides,
): FlowHouse {
  const meta = editionMeta(products);
  const prices = new Set(products.map((product) => unitPriceInCents(product)));
  return {
    slug: collection.slug,
    name: collection.name,
    description: collection.description,
    href,
    bottles,
    priceInCents: meta.fromInCents,
    uniformPrice: prices.size === 1,
    volumeMl: meta.volumeMl,
    look: resolveHouseLook(collection.slug, overrides.houses.get(collection.slug)),
  };
}
