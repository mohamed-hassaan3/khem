import NavGround from "@/src/components/NavGround";
import AccordRow from "@/src/components/collections/AccordRow";
import EditionOpener from "@/src/components/collections/EditionOpener";
import Gestures from "@/src/components/collections/Gestures";
import IngredientPoster from "@/src/components/collections/IngredientPoster";
import NotesTicker from "@/src/components/collections/NotesTicker";
import ScopedGrid from "@/src/components/collections/ScopedGrid";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import TwoDoors from "@/src/components/collections/TwoDoors";
import type { EditionTone } from "@/src/components/collections/tone";
import CollectionGrid, { type CollectionGridItem } from "@/src/components/ecommerce/CollectionGrid";
import type { CategoryViewRow } from "@/src/components/ecommerce/CategoryView";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import OilsJourney from "@/src/components/product/OilsJourney";
import ProductRitual from "@/src/components/product/ProductRitual";
import { accordsFor, editionMeta, frequentNotes, postersFor } from "@/src/lib/collections/derive";
import { facetVocabulary, productFacets } from "@/src/lib/facets";
import { formatVolume } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { unitPriceInCents } from "@/src/lib/pricing";
import { cardPyramid } from "@/src/lib/product-card";
import {
  getEditionIngredients,
  getEditionMists,
  getEditionPerfumes,
  ritualGroups,
} from "@/src/services/collections";
import { getPerfumePyramids, getCollectionsByCategory } from "@/src/services/products";
import { getOilsStory } from "@/src/services/product-story";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * Body Care as an edition — Server Component (`prompts/collection-pages-journeys.md`,
 * Stage D2). Three shapes:
 *
 * - **category** (`/collections/body-care`): two doors, then one shelf with
 *   "one ritual or both" chips, the accord tabs, the oils, services.
 * - **hair** (`/collections/hair-mist`): dark; ticker, the gestures as a
 *   timeline, one full row per accord, the oils, services.
 * - **skin** (`/collections/body-mist`, and any other body collection):
 *   light; ticker, grid with a poster, the accord tabs, the gestures, the
 *   oils, services.
 *
 * Mists mostly carry no notes of their own, so ticker and rows read the
 * pyramid each mist's card would print (`cardPyramid()` — its own, else its
 * namesake perfume's).
 */
type Shape = "category" | "hair" | "skin";

const CARD_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

export default async function BodyEdition({
  locale,
  collection,
  products,
}: {
  locale: Locale;
  collection: CategoryViewRow;
  products: ProductCardData[];
}) {
  const shape: Shape =
    collection.slug === "body-care" ? "category" : collection.slug === "hair-mist" ? "hair" : "skin";
  const tone: EditionTone = shape === "hair" ? "dark" : "light";

  const [dict, ingredients, perfumes, allMists, pyramids, oils, doors] = await Promise.all([
    getDictionary(locale),
    getEditionIngredients(locale),
    getEditionPerfumes(locale),
    getEditionMists(locale),
    getPerfumePyramids(locale),
    getOilsStory(locale),
    shape === "category" ? getCollectionsByCategory(locale, collection.slug) : Promise.resolve([]),
  ]);
  const copy = dict.editions;
  const body = copy.body;

  const pyramidOf = (product: ProductCardData) => cardPyramid(product, pyramids);
  const withPyramids = products.map((product) => {
    const pyramid = pyramidOf(product);
    return {
      topNotes: [...(pyramid?.top ?? [])],
      heartNotes: [...(pyramid?.heart ?? [])],
      baseNotes: [...(pyramid?.base ?? [])],
    };
  });
  const notes = frequentNotes(withPyramids);

  const accords = accordsFor(perfumes, allMists);
  const pageIds = new Set(products.map((product) => product.id));
  const namesakeSlugs = accords
    .filter((accord) => [accord.bodyMist, accord.hairMist].some((mist) => mist && pageIds.has(mist.id)))
    .map((accord) => accord.perfume.slug);
  const posters = postersFor(ingredients, [...products.map((product) => product.slug), ...namesakeSlugs]);

  const groups = ritualGroups(perfumes, allMists, dict).filter((group) =>
    group.items.some((item) => pageIds.has(item.id)),
  );

  // A mist by what it is, a perfume by its concentration ("Eau de Parfum").
  const kind = (product: ProductCardData) =>
    product.productType === "BODY_MIST" || product.productType === "HAIR_MIST"
      ? dict.product.productTypes[product.productType]
      : product.concentration
        ? dict.product.concentrations[product.concentration]
        : product.productType
          ? dict.product.productTypes[product.productType]
          : (product.format ?? "");

  const meta = editionMeta(products);
  const volume = formatVolume(meta.volumeMl);
  const opener = (
    <EditionOpener
      tone={tone}
      homeLabel={dict.collections.home}
      eyebrow={body.eyebrows[shape === "category" ? "bodyCare" : shape === "hair" ? "hairMist" : "bodyMist"]}
      title={collection.name}
      lede={collection.description}
      image={{ url: collection.bannerUrl, alt: collection.bannerAlt }}
      meta={[
        { label: body.mists, value: String(meta.count) },
        ...(volume ? [{ label: copy.meta.flacon, value: volume }] : []),
        ...(meta.fromInCents !== null
          ? [{ label: copy.meta.from, value: <ProductPrice priceInCents={meta.fromInCents} promotion={null} inline className="tabular-nums" /> }]
          : []),
      ]}
    />
  );

  const ritual = groups.length > 0 ? <ProductRitual id="edition-ritual" groups={groups} /> : null;
  const oilsBand = oils ? <OilsJourney id="edition-oils" story={oils} sealText={dict.productStory.seal} /> : null;
  const card = (product: ProductCardData) => <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />;

  if (shape === "category") {
    return (
      <div className="ground-ivory min-h-screen bg-ground-bg">
        <NavGround ground="ivory" />
        {opener}
        <TwoDoors collections={doors} doorLabel={body.door} />
        <ScopedGrid
          items={products.map((product) => ({
            id: product.id,
            scope: product.productType ?? product.collectionSlug,
            node: card(product),
          }))}
          scopes={[
            { key: "BODY_MIST", label: dict.product.productTypes.BODY_MIST },
            { key: "HAIR_MIST", label: dict.product.productTypes.HAIR_MIST },
          ]}
          allLabel={body.allRituals}
          label={body.filterLabel}
          emptyLabel={dict.bodyCare.empty}
          heading={copy.shelf}
        />
        {ritual}
        {oilsBand}
        <ServicesStrip tone="light" />
      </div>
    );
  }

  if (shape === "hair") {
    return (
      <div className="ground-obsidian min-h-screen bg-ground-bg">
        <NavGround ground="obsidian" />
        {opener}
        <NotesTicker notes={notes} tone="dark" />
        <Gestures tone="dark" layout="timeline" eyebrow={body.gestures.eyebrow} title={body.gestures.hairTitle} steps={body.gestures.hair} />
        {products.length === 0 ? (
          <p className="py-16 text-center text-[13px] text-ground-muted">{dict.bodyCare.empty}</p>
        ) : (
          products.map((mist, index) => {
            const accord = accords.find((entry) => entry.hairMist?.id === mist.id) ?? null;
            const pyramid = pyramidOf(mist);
            return (
              <AccordRow
                key={mist.id}
                mist={mist}
                perfume={accord?.perfume ?? null}
                sibling={accord?.bodyMist ?? null}
                locale={locale}
                tone="dark"
                reversed={index % 2 === 1}
                kind={kind}
                notes={pyramid ? [...pyramid.top.slice(0, 2), ...pyramid.heart.slice(0, 1)] : []}
                copy={body.accord}
              />
            );
          })
        )}
        {oilsBand}
        <ServicesStrip tone="dark" />
      </div>
    );
  }

  /* skin — Body Mist, and any other body collection */
  const facets = facetVocabulary([], dict.collections.facets);
  const items: CollectionGridItem[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    priceInCents: unitPriceInCents(product),
    inventory: product.inventory,
    facets: productFacets(product),
    card: card(product),
  }));
  const poster = posters[0];
  return (
    <div className="ground-ivory min-h-screen bg-ground-bg">
      <NavGround ground="ivory" />
      {opener}
      <NotesTicker notes={notes} tone="light" />
      <CollectionGrid
        items={items}
        facetOrder={facets.order}
        facetLabels={facets.labels}
        showSort
        description={null}
        inserts={
          poster
            ? [
                {
                  key: `poster-${poster.slug}`,
                  afterIndex: 1,
                  node: (
                    <IngredientPoster
                      ingredient={poster}
                      kicker={copy.posters.kicker}
                      label={interpolate(copy.posters.open, { name: poster.name })}
                      sizes={CARD_SIZES}
                    />
                  ),
                },
              ]
            : []
        }
      />
      {ritual}
      <Gestures tone="light" layout="band" eyebrow={body.gestures.eyebrow} title={body.gestures.skinTitle} steps={body.gestures.skin} />
      {oilsBand}
      <ServicesStrip tone="light" />
    </div>
  );
}
