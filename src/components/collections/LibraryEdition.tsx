import NavGround from "@/src/components/NavGround";
import ChapterBand from "@/src/components/collections/ChapterBand";
import EditionOpener from "@/src/components/collections/EditionOpener";
import FamilyFinder from "@/src/components/collections/FamilyFinder";
import IngredientPoster from "@/src/components/collections/IngredientPoster";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import OilsJourney from "@/src/components/product/OilsJourney";
import { editionMeta, postersFor, roman } from "@/src/lib/collections/derive";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { getEditionIngredients, getFamilyPortraits } from "@/src/services/collections";
import { getCollectionsByCategory } from "@/src/services/products";
import { getOilsStory } from "@/src/services/product-story";
import type { CollectionHeader } from "@/src/components/ecommerce/CollectionView";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * The perfume library — `/collections/fragrances` as an edition (Stage D3).
 * Opener → family finder → one act per fragrance collection (its banner as a
 * plate, then its shelf with one material poster; Noir's act dark) → oils →
 * services. Acts follow the curated collection order; an empty one is left out.
 */
const CARD_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

export default async function LibraryEdition({
  locale,
  category,
  products,
}: {
  locale: Locale;
  category: CollectionHeader;
  products: ProductCardData[];
}) {
  const dict = await getDictionary(locale);
  const [collections, ingredients, families, oils] = await Promise.all([
    getCollectionsByCategory(locale, category.slug),
    getEditionIngredients(locale),
    getFamilyPortraits(locale, dict),
    getOilsStory(locale),
  ]);
  const copy = dict.editions;
  const meta = editionMeta(products);

  const used = new Set<string>();
  const acts = collections
    .map((collection) => ({ collection, shelf: products.filter((product) => product.collectionSlug === collection.slug) }))
    .filter((act) => act.shelf.length > 0)
    .map((act) => {
      // One poster per act, never one an earlier act already showed.
      const poster = postersFor(ingredients, act.shelf.map((product) => product.slug), 12).find((i) => !used.has(i.slug)) ?? null;
      if (poster) used.add(poster.slug);
      return { ...act, poster };
    });

  return (
    <div className="ground-ivory min-h-screen bg-ground-bg">
      <NavGround ground="ivory" />
      <EditionOpener
        tone="light"
        homeLabel={dict.collections.home}
        eyebrow={copy.library}
        title={category.name}
        lede={category.description}
        image={{ url: category.bannerUrl, alt: category.bannerAlt }}
        meta={[
          { label: copy.meta.fragrances, value: String(meta.count) },
          { label: copy.chapters.label, value: String(acts.length) },
          ...(meta.fromInCents !== null
            ? [{ label: copy.meta.from, value: <ProductPrice priceInCents={meta.fromInCents} promotion={null} inline className="tabular-nums" /> }]
            : []),
        ]}
      />
      <FamilyFinder families={families} tone="light" eyebrow={copy.families.eyebrow} title={copy.families.title} />

      {acts.map(({ collection, shelf, poster }, index) => (
        <ChapterBand
          key={collection.slug}
          collection={collection}
          number={interpolate(copy.chapters.number, { n: roman(index + 1) })}
          tone={collection.slug === "noir" ? "dark" : "light"}
          shape="act"
          enterLabel={copy.chapters.enter}
        >
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-4">
            {shelf.map((product, position) => (
              <div key={product.id} className="contents">
                <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />
                {poster && position === 0 && shelf.length > 1 ? (
                  <IngredientPoster
                    ingredient={poster}
                    kicker={copy.posters.kicker}
                    label={interpolate(copy.posters.open, { name: poster.name })}
                    sizes={CARD_SIZES}
                  />
                ) : null}
              </div>
            ))}
          </div>
        </ChapterBand>
      ))}

      {oils ? <OilsJourney id="edition-oils" story={oils} sealText={dict.productStory.seal} /> : null}
      <ServicesStrip tone="light" />
    </div>
  );
}
