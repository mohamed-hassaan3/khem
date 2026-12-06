import "server-only";

import { cache } from "react";

import type { RitualGroup, RitualItem } from "@/src/components/product/ProductRitual";
import { accordsFor } from "@/src/lib/collections/derive";
import type { Locale } from "@/src/lib/i18n/config";
import type { Dictionary } from "@/src/lib/i18n/dictionaries/en";
import { productHref } from "@/src/lib/routes";
import { SCENT_PROFILE_BANNERS, SCENT_PROFILE_SLUGS, type ScentProfileSlug } from "@/src/lib/scent-profiles";
import { getSupabasePublic } from "@/src/lib/supabase";
import { SCENT_PROFILE_COLUMNS, toScentProfile } from "@/src/schemas/db/catalog";
import { getIngredients } from "@/src/services/content";
import { isScentItem } from "@/src/lib/product-types";
import { getCatalogProductCards, getProductCardsByCategory } from "@/src/services/products";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * The extra reads behind the collection editions
 * (`prompts/collection-pages-journeys.md`). Each is request-memoised, so a
 * page that asks twice — or two bands on one page — costs one query. Every
 * reader degrades to empty, and an empty result hides its band.
 */

/** The ingredient library, for the posters. */
export const getEditionIngredients = cache((locale: Locale) => getIngredients(locale));

/** Every live mist (Body Care's shelf), for the wear · layer · carry pairs. */
export const getEditionMists = cache((locale: Locale) =>
  getProductCardsByCategory(locale, "body-care"),
);

/** Every live perfume (the Fragrances shelf), for the mists' namesakes. */
export const getEditionPerfumes = cache((locale: Locale) =>
  getProductCardsByCategory(locale, "fragrances"),
);

/** Every live set — discovery and gift — for the "sets" and "still choosing" bands. */
export const getEditionSets = cache(async (locale: Locale) => {
  const [discovery, gift] = await Promise.all([
    getProductCardsByCategory(locale, "discovery"),
    getProductCardsByCategory(locale, "gift-set"),
  ]);
  return { discovery, gift };
});

function ritualItem(
  card: ProductCardData,
  role: RitualItem["role"],
  dict: Dictionary,
): RitualItem {
  return {
    role,
    id: card.id,
    name: card.name,
    // A mist is named by what it is ("Hair Mist"), never by its stored
    // concentration; a perfume by its concentration ("Eau de Parfum").
    kind:
      card.productType === "BODY_MIST" || card.productType === "HAIR_MIST"
        ? dict.product.productTypes[card.productType]
        : card.concentration
          ? dict.product.concentrations[card.concentration]
          : card.productType
            ? dict.product.productTypes[card.productType]
            : (card.format ?? ""),
    href: productHref(card),
    imageUrl: card.primaryImage.url,
    imageAlt: card.primaryImage.alt,
    priceInCents: card.priceInCents,
    promotion: card.promotion,
    volumeMl: card.volumeMl,
    inventory: card.inventory,
  };
}

/**
 * The tabbed ritual for a shelf: each perfume that has a namesake mist, with
 * its Body Mist and Hair Mist (decision 6's name rule, `accordsFor()`).
 * The perfume's name labels its tab.
 */
export function ritualGroups(
  perfumes: readonly ProductCardData[],
  mists: readonly ProductCardData[],
  dict: Dictionary,
): RitualGroup[] {
  return accordsFor(perfumes, mists).map((accord) => ({
    key: accord.key,
    label: accord.perfume.name,
    items: [
      ritualItem(accord.perfume, "wear", dict),
      ...(accord.bodyMist ? [ritualItem(accord.bodyMist, "layer", dict)] : []),
      ...(accord.hairMist ? [ritualItem(accord.hairMist, "carry", dict)] : []),
    ],
  }));
}

/** One family in the finder: its page, name and round portrait. */
export interface FamilyPortrait {
  slug: ScentProfileSlug;
  name: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

/**
 * The five scent families for the family finder, in canonical order — one
 * query for all five. A missing or unreadable row falls back to the
 * dictionary name and the constant banner, as the profile page itself does.
 */
export const getFamilyPortraits = cache(async (locale: Locale, dict: Dictionary): Promise<FamilyPortrait[]> => {
  const supabase = getSupabasePublic();
  const stored = new Map<string, { name: string; description: string; bannerUrl: string; bannerAlt: string }>();
  if (supabase) {
    const { data, error } = await supabase.from("ScentProfile").select(SCENT_PROFILE_COLUMNS);
    if (error) console.error(`[collections] getFamilyPortraits failed: ${error.message}`);
    for (const row of data ?? []) {
      const profile = toScentProfile(row, locale);
      if (profile) stored.set(profile.slug, profile);
    }
  }
  return SCENT_PROFILE_SLUGS.map((slug) => {
    const row = stored.get(slug);
    const copy = dict.collections.scentProfiles[slug];
    return {
      slug,
      name: row?.name ?? copy.name,
      description: row?.description ?? copy.description,
      imageUrl: row?.bannerUrl ?? SCENT_PROFILE_BANNERS[slug],
      imageAlt: row?.bannerAlt ?? copy.bannerAlt,
    };
  });
});

/**
 * Every scent family's shelf, for the family explorer — two queries for all
 * five (the memberships, and the catalogue's cards, which the page usually
 * has in hand already), not ten. Membership order is the family's own
 * `sortOrder`; sets and objects never belong (`isScentItem`).
 */
export const getFamilyShelves = cache(
  async (locale: Locale): Promise<Record<ScentProfileSlug, ProductCardData[]>> => {
    const shelves = (): Record<ScentProfileSlug, ProductCardData[]> => ({
      oriental: [],
      floral: [],
      fresh: [],
      woody: [],
      gourmand: [],
    });
    const supabase = getSupabasePublic();
    if (!supabase) return shelves();
    const [{ data, error }, cards] = await Promise.all([
      supabase.from("ScentProfileProduct").select("profileSlug, productSlug, sortOrder").order("sortOrder"),
      getCatalogProductCards(locale),
    ]);
    if (error) {
      console.error(`[collections] getFamilyShelves failed: ${error.message}`);
      return shelves();
    }
    const bySlug = new Map(cards.filter((card) => isScentItem(card)).map((card) => [card.slug, card]));
    const result = shelves();
    for (const row of data ?? []) {
      const profile = SCENT_PROFILE_SLUGS.find((slug) => slug === row.profileSlug);
      const card = typeof row.productSlug === "string" ? bySlug.get(row.productSlug) : undefined;
      if (profile && card) result[profile].push(card);
    }
    return result;
  },
);
