import "server-only";

import { editionMeta } from "@/src/lib/collections/derive";
import { resolveBottleLook, resolveHouseLook } from "@/src/lib/collections/flow-style";
import type { Locale } from "@/src/lib/i18n/config";
import { unitPriceInCents } from "@/src/lib/pricing";
import { productHref } from "@/src/lib/routes";
import { getBottleCutouts } from "@/src/services/bottle-cutouts";
import type { FlowOverrides } from "@/src/services/collection-flow";
import type { ProductCardData } from "@/src/types/catalog";

import { accordKey } from "@/src/lib/product-card";

import { mistLook } from "./mist-palettes";
import { flowOrderOf, orderByPosition } from "./palettes";
import type { FlowBottle, FlowHouse, MistBottle, MistPair } from "./types";

const NO_OVERRIDES: FlowOverrides = { houses: new Map(), bottles: new Map() };

interface Pyramid {
  top: readonly string[];
  heart: readonly string[];
  base: readonly string[];
}

/**
 * Mists → the bottles the mist openings animate (`prompts/mist-openings.md`),
 * in the order given: cut-outs as every flow, the notes a mist's card prints
 * (`cardPyramid()` — its own, else its namesake perfume's), its description,
 * and its accord's designed colours.
 */
export async function toMistBottles(
  products: readonly ProductCardData[],
  locale: Locale,
  pyramidOf: (product: ProductCardData) => Pyramid | null,
): Promise<MistBottle[]> {
  const bottles = await toFlowBottles(products, locale, NO_OVERRIDES);
  return bottles.map((bottle, i) => {
    const product = products[i]!;
    const pyramid = pyramidOf(product);
    const accord = accordKey(product.name);
    return {
      ...bottle,
      top: [...(pyramid?.top ?? bottle.top)],
      heart: [...(pyramid?.heart ?? bottle.heart)],
      base: [...(pyramid?.base ?? bottle.base)],
      description: product.description,
      accord,
      mist: mistLook(accord),
    };
  });
}

/**
 * Hair mist + body mist of the same accord, in the hair mists' order. An
 * accord with only one of the two is left out: the Threshold shows pairs.
 */
export function toMistPairs(bottles: readonly MistBottle[], types: ReadonlyMap<string, string | null>): MistPair[] {
  const body = new Map<string, MistBottle>();
  for (const bottle of bottles) {
    if (types.get(bottle.id) === "BODY_MIST" && !body.has(bottle.accord)) body.set(bottle.accord, bottle);
  }
  const seen = new Set<string>();
  return bottles.flatMap((hair) => {
    if (types.get(hair.id) !== "HAIR_MIST" || seen.has(hair.accord)) return [];
    const pair = body.get(hair.accord);
    if (!pair) return [];
    seen.add(hair.accord);
    return [{ accord: hair.accord, name: hair.name, hair, body: pair }];
  });
}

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
