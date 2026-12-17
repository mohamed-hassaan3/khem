import type { ReactNode } from "react";

import NavGround from "@/src/components/NavGround";
import DiscoverySplit from "@/src/components/collections/DiscoverySplit";
import EditionOpener from "@/src/components/collections/EditionOpener";
import GemPoster from "@/src/components/collections/GemPoster";
import IngredientPoster from "@/src/components/collections/IngredientPoster";
import Manifesto from "@/src/components/collections/Manifesto";
import NotesTicker from "@/src/components/collections/NotesTicker";
import PosterWall from "@/src/components/collections/PosterWall";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import { orderHouseProducts, toFlowBottles } from "@/src/components/collections/flow/build";
import Rotunda from "@/src/components/collections/flow/Rotunda";
import { rotundaAtmosphere } from "@/src/lib/collections/flow-style";
import Eclipse from "@/src/components/collections/flow/Eclipse";
import { GemCabinet, NoirLedger, SignatureScenes } from "@/src/components/collections/flow/EditionBands";
import { getFlowOverrides } from "@/src/services/collection-flow";
import SunPath from "@/src/components/collections/flow/SunPath";
import Vitrine from "@/src/components/collections/flow/Vitrine";
import Spotlight from "@/src/components/collections/Spotlight";
import StoneSelector from "@/src/components/collections/StoneSelector";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import CollectionGrid, { type CollectionGridItem } from "@/src/components/ecommerce/CollectionGrid";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import OilsJourney from "@/src/components/product/OilsJourney";
import ProductRitual from "@/src/components/product/ProductRitual";
import {
  editionMeta,
  frequentNotes,
  postersFor,
  setsNaming,
  singleCampaign,
  spotlightPicks,
} from "@/src/lib/collections/derive";
import { gemHue } from "@/src/lib/collections/gems";
import { facetVocabulary, productFacets } from "@/src/lib/facets";
import { formatVolume } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { unitPriceInCents } from "@/src/lib/pricing";
import { cardPyramid } from "@/src/lib/product-card";
import { getBenefitSettings } from "@/src/services/benefits";
import {
  getEditionIngredients,
  getEditionMists,
  getEditionSets,
  ritualGroups,
} from "@/src/services/collections";
import { getOilsStory } from "@/src/services/product-story";
import type { CollectionHeader } from "@/src/components/ecommerce/CollectionView";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * A fragrance collection as an edition — Server Component
 * (`prompts/collection-pages-journeys.md`, Stage D1, decision 2).
 *
 * Signature (daylight), Noir (night) and Gemstone (the cabinet) each have a
 * sequence of shared bands; any other fragrance collection an editor creates
 * gets the default sequence, so a new chapter is never a bare grid. Every
 * derived band hides itself when it has nothing to show.
 */
type Edition = "signature" | "noir" | "gemstone" | "default";

const CARD_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";
const POSTER_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

/**
 * The product each edition puts in the spotlight, by the house's choice
 * (owner, 2026-12-06). Missing or sold out → the best seller instead.
 */
const SPOTLIGHT: Record<Edition, readonly string[]> = {
  signature: ["onyx-night"],
  gemstone: ["amber"],
  noir: [],
  default: [],
};

function editionOf(slug: string): Edition {
  return slug === "signature" || slug === "noir" || slug === "gemstone" ? slug : "default";
}

export default async function FragranceEdition({
  locale,
  collection,
  products,
}: {
  locale: Locale;
  collection: CollectionHeader;
  products: ProductCardData[];
}) {
  const edition = editionOf(collection.slug);
  const tone: EditionTone = edition === "noir" ? "dark" : "light";

  const [dict, ingredients, mists, sets, oils, benefits] = await Promise.all([
    getDictionary(locale),
    getEditionIngredients(locale),
    getEditionMists(locale),
    getEditionSets(locale),
    getOilsStory(locale),
    getBenefitSettings(),
  ]);
  const copy = dict.editions;

  const meta = editionMeta(products);
  const volume = formatVolume(meta.volumeMl);
  /* No count: the number changes as the house grows (owner, 2026-12-06). */
  const metaItems = [
    ...(volume ? [{ label: copy.meta.flacon, value: volume }] : []),
    ...(meta.fromInCents !== null
      ? [{ label: copy.meta.from, value: <ProductPrice priceInCents={meta.fromInCents} promotion={null} inline className="tabular-nums" /> }]
      : []),
  ];
  const campaign = singleCampaign(products);

  const notes = frequentNotes(products);
  const posters = postersFor(ingredients, products.map((product) => product.slug));
  /*
   * Two posters stand in the grid; the wall carries the rest, so a material is
   * never shown twice on one page. A wall of one is not a wall — it hides.
   */
  const gridPosters = posters.slice(0, 2);
  const wallPosters = posters.slice(gridPosters.length);
  const posterCopy = copy.posters;
  const tiers = dict.productStory.tierShort;
  const spotlightCopy = { eyebrow: copy.spotlight.eyebrow, discover: copy.spotlight.discover, tiers };
  const groups = ritualGroups(products, mists, dict);

  /* ── the grid, with its editorial inserts ── */
  const stoneGrid = edition === "gemstone";
  const items: CollectionGridItem[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    priceInCents: unitPriceInCents(product),
    inventory: product.inventory,
    facets: productFacets(product),
    card: stoneGrid ? (
      <div data-stone-item={product.slug} className="h-full transition-[opacity,filter] duration-700 ease-luxury-bezier">
        <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />
      </div>
    ) : (
      <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />
    ),
  }));

  const inserts: { key: string; afterIndex: number; node: ReactNode }[] =
    edition === "gemstone"
      ? /*
         * Every other stone gets its colour, standing right after its own card
         * (a stone's poster beside another stone's bottle read as a mistake).
         */
        products
          .map((product, position) => ({ product, position }))
          .filter(({ position }) => position % 2 === 0)
          .slice(0, 3)
          .map(({ product, position }) => ({
            key: `gem-${product.slug}`,
            afterIndex: position,
            node: (
              <div data-stone-item={product.slug} className="h-full transition-[opacity,filter] duration-700 ease-luxury-bezier">
                <GemPoster product={product} locale={locale} kicker={copy.stones.kicker} />
              </div>
            ),
          }))
      : gridPosters.map((ingredient, index) => ({
          key: `poster-${ingredient.slug}`,
          afterIndex: [1, 4][index],
          node: (
            <IngredientPoster
              ingredient={ingredient}
              kicker={posterCopy.kicker}
              sizes={POSTER_SIZES}
            />
          ),
        }));

  const facets = facetVocabulary([], dict.collections.facets);
  const grid = (
    <div className={`${groundClass(tone)} bg-ground-bg`} {...(stoneGrid ? { "data-stone-grid": "" } : {})}>
      <CollectionGrid
        items={items}
        facetOrder={facets.order}
        facetLabels={facets.labels}
        showSort
        inserts={inserts}
        // The opener's lede already carries the description.
        description={null}
      />
    </div>
  );

  const spotlights = spotlightPicks(products, edition === "noir" ? 2 : 1, SPOTLIGHT[edition]);
  const spotlight = (product: ProductCardData, reversed = false) => (
    <Spotlight
      key={product.id}
      product={product}
      locale={locale}
      tone={tone}
      reversed={reversed}
      kicker={collection.name}
      pyramid={cardPyramid(product, new Map())}
      copy={spotlightCopy}
    />
  );

  const ritual = groups.length > 0 ? <ProductRitual id="edition-ritual" groups={groups} /> : null;
  const oilsBand = oils ? <OilsJourney id="edition-oils" story={oils} sealText={dict.productStory.seal} /> : null;
  const discoverySet = spotlightPicks(sets.discovery, 1)[0];
  const discoveryBand =
    benefits.discoveryCreditEnabled && discoverySet ? (
      <DiscoverySplit
        set={discoverySet}
        locale={locale}
        tone="light"
        copy={{ eyebrow: copy.discovery.eyebrow, body: dict.discovery.promise.steps.unlock.body, cta: copy.discovery.cta }}
      />
    ) : null;

  const opener = (
    <EditionOpener
      tone={tone}
      homeLabel={dict.collections.home}
      eyebrow={edition === "default" ? null : copy.eyebrows[edition]}
      title={collection.name}
      lede={collection.description}
      image={{ url: collection.bannerUrl, alt: collection.bannerAlt }}
      meta={metaItems}
    >
      {campaign ? (
        <p dir="auto" className="mt-3 inline-flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] tracking-[0.08em] text-ground-muted md:mt-6">
          <span className="border border-ground-accent/40 px-2.5 py-1 font-heading text-[9px] uppercase tracking-[0.2em] text-ground-accent">
            {campaign.label}
          </span>
          <span>
            {interpolate(campaign.count === 1 ? dict.collections.campaignOne : dict.collections.campaign, { count: campaign.count })}
          </span>
        </p>
      ) : null}
    </EditionOpener>
  );

  /*
   * The flow (`prompts/collections-bottle-flow.md`): Signature, Gemstone and
   * Noir open with their animated stage and the band under it instead of the
   * banner opener. Everything after it is unchanged. Any other fragrance
   * collection — or an edition with nothing to show — keeps the opener.
   */
  /*
   * Any other fragrance collection opens with the Rotunda
   * (`prompts/collections-rotunda.md`), its room in the house's atmosphere.
   */
  const flowOverrides = await getFlowOverrides([collection.slug], products.map((product) => product.slug));
  const flowBottles =
    products.length > 0
      ? await toFlowBottles(orderHouseProducts(collection.slug, products, flowOverrides), locale, flowOverrides)
      : [];
  const flowHero =
    flowBottles.length === 0 ? null : edition === "signature" ? (
      <>
        <SunPath bottles={flowBottles} collectionName={collection.name} />
        <SignatureScenes bottles={flowBottles} collectionName={collection.name} locale={locale} />
      </>
    ) : edition === "gemstone" ? (
      <>
        <Vitrine bottles={flowBottles} collectionName={collection.name} />
        <GemCabinet bottles={flowBottles} locale={locale} />
      </>
    ) : edition === "noir" ? (
      <>
        <Eclipse bottles={flowBottles} collectionName={collection.name} />
        <NoirLedger bottles={flowBottles} locale={locale} />
      </>
    ) : (
      <Rotunda
        bottles={flowBottles}
        collectionName={collection.name}
        atmosphere={rotundaAtmosphere(flowOverrides.houses.get(collection.slug))}
      />
    );
  const top = flowHero ?? opener;

  if (edition === "noir") {
    const noirSets = setsNaming([...sets.discovery, ...sets.gift], collection.name);
    return (
      <div className="ground-obsidian min-h-screen bg-ground-bg">
        <NavGround ground="obsidian" />
        {top}
        <NotesTicker notes={notes} tone="dark" />
        {spotlights[0] ? spotlight(spotlights[0]) : null}
        <PosterWall posters={posters} tone="dark" copy={posterCopy} />
        {spotlights[1] ? spotlight(spotlights[1], true) : null}
        {/* A third Noir would otherwise have nowhere to be bought. */}
        {products.length > spotlights.length ? grid : null}
        <Manifesto text={copy.manifestos.noir} tone="dark" />
        {noirSets.length > 0 ? (
          <section className={`ground-obsidian bg-ground-bg pb-16 text-ground md:pb-24 ${GUTTER}`}>
            <div className="mx-auto max-w-350">
              <p className="eyebrow">{copy.sets.eyebrow}</p>
              <h2 className="mb-8 mt-3 font-heading text-[clamp(1.9rem,4vw,3.6rem)] font-normal leading-tight md:mb-12">
                {interpolate(copy.sets.title, { name: collection.name })}
              </h2>
              <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4">
                {noirSets.map((set) => (
                  <ProductCard key={set.id} product={set} locale={locale} sizes={CARD_SIZES} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
        <ServicesStrip tone="dark" />
      </div>
    );
  }

  if (edition === "gemstone") {
    return (
      <div className="ground-ivory min-h-screen bg-ground-bg">
        <NavGround ground={flowHero ? "obsidian" : "ivory"} />
        {top}
        {products.length > 1 ? (
          <div className={`ground-ivory bg-ground-bg pt-8 md:pt-12 ${GUTTER}`}>
            <div className="mx-auto max-w-350">
              <StoneSelector
                stones={products.map((product) => ({
                  slug: product.slug,
                  name: product.name,
                  note: product.topNotes[0] ?? null,
                  hue: gemHue(product.slug),
                }))}
                label={copy.stones.label}
              />
            </div>
          </div>
        ) : null}
        {grid}
        {spotlights[0] ? spotlight(spotlights[0]) : null}
        {ritual}
        <ServicesStrip tone="light" />
      </div>
    );
  }

  /* Signature, and any fragrance collection without an edition of its own. */
  return (
    <div className="ground-ivory min-h-screen bg-ground-bg">
      {/* The Rotunda is a dark stage, like Noir's: the header sits on obsidian over it. */}
      <NavGround ground={flowHero && edition === "default" ? "obsidian" : "ivory"} />
      {top}
      <NotesTicker notes={notes} tone="light" />
      {edition === "signature" ? <Manifesto text={copy.manifestos.signature} tone="light" eyebrow={copy.manifestoEyebrow} /> : null}
      {grid}
      {spotlights[0] ? spotlight(spotlights[0]) : null}
      {wallPosters.length > 1 ? <PosterWall posters={wallPosters} tone="light" copy={posterCopy} /> : null}
      {ritual}
      {oilsBand}
      {edition === "signature" ? discoveryBand : null}
      <ServicesStrip tone="light" />
    </div>
  );
}
