import "server-only";

import { editionMeta } from "@/src/lib/collections/derive";
import type { Locale } from "@/src/lib/i18n/config";
import { unitPriceInCents } from "@/src/lib/pricing";
import { productHref } from "@/src/lib/routes";
import { getBottleCutouts } from "@/src/services/bottle-cutouts";
import type { ProductCardData } from "@/src/types/catalog";

import type { FlowBottle, FlowHouse } from "./types";

/**
 * Catalogue rows → the plain bottles the flows animate, with each product's
 * cut-out attached in one query. Server-only: the client islands receive the
 * result as props.
 */
export async function toFlowBottles(
  products: readonly ProductCardData[],
  locale: Locale,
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
    };
  });
}

/** One house for `/collections`: its bottles plus the facts the stage prints. */
export function toFlowHouse(
  collection: { slug: string; name: string; description: string },
  href: string,
  products: readonly ProductCardData[],
  bottles: FlowBottle[],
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
  };
}
