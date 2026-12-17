import type { Metadata } from "next";

import { ChapterPlate } from "@/src/components/collections/ChapterBand";
import ChapterRail from "@/src/components/collections/ChapterRail";
import FamilyFinder from "@/src/components/collections/FamilyFinder";
import { orderHouseProducts, toFlowBottles, toFlowHouse } from "@/src/components/collections/flow/build";
import { HousesDoors, HousesProcession } from "@/src/components/collections/flow/HousesBands";
import HousesFlow from "@/src/components/collections/flow/HousesFlow";
import { HOUSE_ORDER, orderByPosition } from "@/src/components/collections/flow/palettes";
import { getFlowOverrides } from "@/src/services/collection-flow";
import CollectionView from "@/src/components/ecommerce/CollectionView";
import OilsJourney from "@/src/components/product/OilsJourney";
import ProductRitual from "@/src/components/product/ProductRitual";
import { roman } from "@/src/lib/collections/derive";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { getEditionMists, getFamilyPortraits, ritualGroups } from "@/src/services/collections";
import { getOilsStory } from "@/src/services/product-story";
import { isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { jsonLdHtml } from "@/src/lib/json-ld";
import { collectionGraph } from "@/src/lib/structured-data";
import { collectionShelfSlug } from "@/src/lib/routes";
import { getCatalogProductCards, getCategories, getCollections, getMerchPage } from "@/src/services/products";

/**
 * ISR, 1 hour.
 *
 * AGENTS.md §8 lists `/collections` as static; an hourly revalidate keeps it
 * prerendered while letting a catalog edit land without a redeploy, matching
 * the other listing routes. A catalog edit does not wait for it —
 * `revalidateCollection()` and `revalidateCategory()` re-render this page on
 * the write — so the window is only a backstop.
 */
export const revalidate = 3600;

const PATH = "/collections";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const [dict, page] = await Promise.all([
    getDictionary(activeLocale),
    getMerchPage(activeLocale, "all-collections"),
  ]);

  return localeMetadata({
    locale: activeLocale,
    path: PATH,
    title: page?.name ?? dict.collections.meta.title,
    description: page?.description ?? dict.collections.meta.description,
    ogTitle: page?.name ?? dict.collections.meta.ogTitle,
    ogDescription: page?.description ?? dict.collections.meta.ogDescription,
  });
}

/**
 * The complete catalogue — every product the house makes.
 *
 * This page holds *everything*: the three fragrance collections plus body care,
 * discovery sets, and gift sets. Each collection keeps its own
 * page under `/collections/[slug]` as the place to buy from — a card here links
 * back to it via `productHref()` — so widening the listing does not create a
 * second checkout URL for the same goods.
 *
 * It offers one filter row and one parameter. Every chip writes `?facet=`,
 * whether it names a collection or a merchandising cut that crosses all of them
 * (best sellers, new arrivals): from the visitor's side those
 * are one gesture, so they are one vocabulary. See `src/lib/facets.ts`.
 */
export default async function Collections({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout has already rejected any segment that is not a real locale.
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // Fetched after the locale, which now decides what comes back.
  const dict = await getDictionary(activeLocale);
  const [products, page, collections, categories, mists, oils, families] = await Promise.all([
    getCatalogProductCards(activeLocale),
    getMerchPage(activeLocale, "all-collections"),
    getCollections(activeLocale),
    getCategories(activeLocale),
    getEditionMists(activeLocale),
    getOilsStory(activeLocale),
    getFamilyPortraits(activeLocale, dict),
  ]);
  const copy = dict.editions;

  /*
   * The edition around the buying tool (`prompts/collection-pages-journeys.md`,
   * D3): a chapter rail above the grid; after it, the chapters as doors (one
   * per collection with something on it), the accord tabs, the oils and the
   * family finder.
   */
  /*
   * Each chapter links to the page that represents its collection — the
   * category, when the collection is that category's only one
   * (`collectionShelfSlug()`, prompts/seo-ai-search.md D1) — so the overview
   * never links to a URL whose canonical is elsewhere.
   */
  const enabledCategories = new Set(categories.map((category) => category.slug));
  const chapters = collections
    .filter((collection) => products.some((product) => product.collectionSlug === collection.slug))
    .map((collection) => ({
      collection: {
        ...collection,
        slug: collectionShelfSlug(collection, collections, enabledCategories),
      },
    }))
    .map((chapter, index) => ({ ...chapter, number: interpolate(copy.chapters.number, { n: roman(index + 1) }) }));
  const perfumes = products.filter((product) => product.productType === "PERFUME");

  /*
   * The Houses (`prompts/collections-bottle-flow.md`): every fragrance
   * collection with a perfume on it, in the admin's flow order
   * (`prompts/collections-flow-admin.md`) — else the mockup's (Signature,
   * Gemstone, Noir), else the collection sort order — leaving out any house
   * the admin hid, each house's bottles in the order its own page shows them.
   */
  const fragranceChapters = chapters
    .filter(({ collection }) => collection.kind === "FRAGRANCE")
    .map((chapter) => ({
      ...chapter,
      // Order by the collection's own slug — the chapter's may be its category's.
      slug: collections.find((row) => row.id === chapter.collection.id)?.slug ?? chapter.collection.slug,
    }));
  const flowOverrides = await getFlowOverrides(
    fragranceChapters.map(({ slug }) => slug),
    perfumes.map((product) => product.slug),
  );
  const housePositions = new Map<string, number>();
  for (const { slug } of fragranceChapters) {
    const at = flowOverrides.houses.get(slug)?.position;
    if (at !== undefined) housePositions.set(slug, at);
  }
  const houseChapters = orderByPosition(
    fragranceChapters.filter(({ slug }) => !flowOverrides.houses.get(slug)?.hidden),
    HOUSE_ORDER,
    housePositions,
  );
  const houses = (
    await Promise.all(
      houseChapters.map(async ({ collection }) => {
        // The chapter's slug may be its category's; the products carry the collection's own.
        const own = collections.find((row) => row.id === collection.id) ?? collection;
        const items = orderHouseProducts(
          own.slug,
          perfumes.filter((product) => product.collectionSlug === own.slug),
          flowOverrides,
        );
        if (items.length === 0) return null;
        const bottles = await toFlowBottles(items, activeLocale, flowOverrides);
        return toFlowHouse(own, `/collections/${collection.slug}`, items, bottles, flowOverrides);
      }),
    )
  ).filter((house) => house !== null);
  const pageTitle = page?.name ?? dict.collections.all.name;
  const groups = ritualGroups(perfumes, mists, dict);

  /*
   * No collection list is fetched: the chips come from `FACET_ORDER` and their
   * labels from the dictionary, so the overview needs the products and nothing
   * else. The tab bar that did need the list belongs to `[slug]`.
   */
  return (
    <>
      {/*
       * `CollectionPage` (prompts/seo-ai-search.md, D5): the h1 and lede
       * `<CollectionView>` prints for the overview, in its own fallback order.
       */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(
          collectionGraph({
            locale: activeLocale,
            name: page?.name ?? dict.collections.all.name,
            description: page?.description ?? dict.collections.all.description,
            path: PATH,
          }),
        )}
      />
      <CollectionView
        locale={activeLocale}
        collection={null}
        products={products}
        overviewPage={page}
        eyebrow={copy.overview}
        navGround={houses.length > 0 ? "obsidian" : "ivory"}
        opener={houses.length > 0 ? <HousesFlow houses={houses} title={pageTitle} /> : undefined}
        before={
          <>
          {houses.length > 0 ? (
            <>
              <HousesProcession houses={houses} locale={activeLocale} />
              <HousesDoors houses={houses} locale={activeLocale} />
            </>
          ) : null}
          <ChapterRail
            label={copy.chapters.label}
            chapters={chapters.map(({ collection, number }) => ({ slug: collection.slug, name: collection.name, number }))}
          />
          </>
        }
        after={
          <>
            {/* The chapters as doors — the grid above already shows every product. */}
            <section className="ground-ivory bg-ground-bg px-4 py-12 sm:px-6 md:px-10 md:py-20 lg:px-12 xl:px-16">
              <div className="mx-auto max-w-350">
                <p className="eyebrow">{copy.chapters.label}</p>
                <ul className="m-0 mt-6 grid list-none grid-cols-2 gap-3 p-0 md:mt-10 md:gap-5">
                  {chapters.map(({ collection, number }) => (
                    <li key={collection.slug}>
                      <ChapterPlate collection={collection} number={number} enterLabel={copy.chapters.enter} shape="door" />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
            {groups.length > 0 ? <ProductRitual id="edition-ritual" groups={groups} /> : null}
            {oils ? <OilsJourney id="edition-oils" story={oils} sealText={dict.productStory.seal} /> : null}
            <FamilyFinder families={families} tone="light" eyebrow={copy.families.eyebrow} title={copy.families.title} />
          </>
        }
      />
    </>
  );
}
