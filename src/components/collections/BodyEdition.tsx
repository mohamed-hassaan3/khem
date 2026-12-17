import NavGround from "@/src/components/NavGround";
import AccordRow from "@/src/components/collections/AccordRow";
import EditionOpener from "@/src/components/collections/EditionOpener";
import Gestures from "@/src/components/collections/Gestures";
import IngredientPoster from "@/src/components/collections/IngredientPoster";
import NotesTicker from "@/src/components/collections/NotesTicker";
import ScopedGrid from "@/src/components/collections/ScopedGrid";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import TwoDoors from "@/src/components/collections/TwoDoors";
import { toMistBottles, toMistPairs } from "@/src/components/collections/flow/build";
import MistHammam from "@/src/components/collections/flow/MistHammam";
import MistLedger from "@/src/components/collections/flow/MistLedger";
import MistThreshold from "@/src/components/collections/flow/MistThreshold";
import MistTrail from "@/src/components/collections/flow/MistTrail";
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
 * Stage D2). The three mist pages open with the mist flows
 * (`prompts/mist-openings.md`) in place of the banner opener. Three shapes:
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
type Shape = "category" | "hair" | "skin" | "range";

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
    collection.slug === "body-care"
      ? "category"
      : collection.slug === "hair-mist"
        ? "hair"
        : collection.slug === "body-mist"
          ? "skin"
          : "range";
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
      eyebrow={shape === "range" ? null : body.eyebrows[shape === "category" ? "bodyCare" : shape === "hair" ? "hairMist" : "bodyMist"]}
      title={collection.name}
      lede={collection.description}
      image={{ url: collection.bannerUrl, alt: collection.bannerAlt }}
      meta={[
        ...(volume ? [{ label: copy.meta.flacon, value: volume }] : []),
        ...(meta.fromInCents !== null
          ? [{ label: copy.meta.from, value: <ProductPrice priceInCents={meta.fromInCents} promotion={null} inline className="tabular-nums" /> }]
          : []),
      ]}
    />
  );

  /*
   * The mist openings (`prompts/mist-openings.md`): The Trail on Hair Mist, The
   * Hammam on Body Mist, The Threshold (and the accord ledger) on Body Care.
   * With nothing to show — no mists, or on Body Care no complete hair + body
   * pair — the page keeps its opener. Any other body range is unchanged.
   */
  const mistBottles = shape === "range" || products.length === 0 ? [] : await toMistBottles(products, locale, pyramidOf);
  const mistPairs =
    shape === "category"
      ? toMistPairs(mistBottles, new Map(products.map((product) => [product.id, product.productType ?? null])))
      : [];
  const mistHero =
    shape === "hair" && mistBottles.length > 0 ? (
      <MistTrail bottles={mistBottles} collectionName={collection.name} />
    ) : shape === "skin" && mistBottles.length > 0 ? (
      <MistHammam bottles={mistBottles} collectionName={collection.name} />
    ) : shape === "category" && mistPairs.length > 0 ? (
      <MistThreshold pairs={mistPairs} collectionName={collection.name} />
    ) : null;
  const top = mistHero ?? opener;
  const ledger =
    shape === "category" && mistPairs.length > 0 ? (
      <MistLedger
        pairs={mistPairs}
        copy={dict.collectionsFlow.mists.ledger}
        kinds={{ hair: dict.product.productTypes.HAIR_MIST, body: dict.product.productTypes.BODY_MIST }}
      />
    ) : null;

  const ritual = groups.length > 0 ? <ProductRitual id="edition-ritual" groups={groups} /> : null;
  const oilsBand = oils ? <OilsJourney id="edition-oils" story={oils} sealText={dict.productStory.seal} /> : null;
  const card = (product: ProductCardData) => <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />;

  if (shape === "category") {
    return (
      <div className="ground-ivory min-h-screen bg-ground-bg">
        <NavGround ground="ivory" />
        {top}
        {ledger}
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

  /*
   * Hair Mist (dark) and Body Mist (light, owner 2026-12-06) share one design:
   * the gestures as a timeline, then one full row per accord linking its
   * Eau de Parfum and its other mist at live prices.
   */
  if (shape === "hair" || shape === "skin") {
    const hair = shape === "hair";
    const rowTone: EditionTone = hair ? "dark" : "light";
    return (
      <div className={`${hair ? "ground-obsidian" : "ground-ivory"} min-h-screen bg-ground-bg`}>
        <NavGround ground={hair ? "obsidian" : "ivory"} />
        {top}
        <NotesTicker notes={notes} tone={rowTone} />
        <Gestures
          tone={rowTone}
          layout="timeline"
          eyebrow={body.gestures.eyebrow}
          title={hair ? body.gestures.hairTitle : body.gestures.skinTitle}
          steps={hair ? body.gestures.hair : body.gestures.skin}
        />
        {products.length === 0 ? (
          <p className="py-16 text-center text-[13px] text-ground-muted">{dict.bodyCare.empty}</p>
        ) : (
          products.map((mist, index) => {
            const accord =
              accords.find((entry) => (hair ? entry.hairMist : entry.bodyMist)?.id === mist.id) ?? null;
            const pyramid = pyramidOf(mist);
            return (
              <AccordRow
                key={mist.id}
                mist={mist}
                perfume={accord?.perfume ?? null}
                sibling={(hair ? accord?.bodyMist : accord?.hairMist) ?? null}
                locale={locale}
                tone={rowTone}
                reversed={index % 2 === 1}
                kind={kind}
                notes={pyramid ? [...pyramid.top.slice(0, 2), ...pyramid.heart.slice(0, 1)] : []}
                copy={{ ...body.accord, lighter: hair ? body.accord.lighter : body.accord.lighterSkin }}
              />
            );
          })
        )}
        {oilsBand}
        <ServicesStrip tone={rowTone} />
      </div>
    );
  }

  /* range — any other body collection: a grid, the accord tabs, the gestures */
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
