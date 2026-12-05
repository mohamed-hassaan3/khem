import NavGround from "@/src/components/NavGround";
import EditionOpener from "@/src/components/collections/EditionOpener";
import FamilyFinder from "@/src/components/collections/FamilyFinder";
import NotesTicker from "@/src/components/collections/NotesTicker";
import PosterWall from "@/src/components/collections/PosterWall";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import { GUTTER } from "@/src/components/collections/tone";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import { frequentNotes, postersFor } from "@/src/lib/collections/derive";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { cardPyramid } from "@/src/lib/product-card";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";
import { getEditionIngredients, getFamilyPortraits } from "@/src/services/collections";
import { getPerfumePyramids } from "@/src/services/products";
import type { CollectionHeader } from "@/src/components/ecommerce/CollectionView";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * A scent family as an edition — `/collections/<family>` (Stage D3). Opener →
 * the five families as the switcher → the family's most frequent notes →
 * its products grouped by how they are used: wear it (perfumes), layer it
 * (body mists), carry it (hair mists); an empty group disappears → the
 * family's materials → services.
 */
type Group = "wear" | "layer" | "carry" | "other";

const CARD_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

function groupOf(product: ProductCardData): Group {
  if (product.productType === "BODY_MIST") return "layer";
  if (product.productType === "HAIR_MIST") return "carry";
  if (product.productType === "PERFUME" || (product.productType === null && product.collectionKind === "FRAGRANCE")) return "wear";
  return "other";
}

export default async function FamilyEdition({
  locale,
  family,
  header,
  products,
}: {
  locale: Locale;
  family: ScentProfileSlug;
  header: CollectionHeader;
  products: ProductCardData[];
}) {
  const dict = await getDictionary(locale);
  const [families, ingredients, pyramids] = await Promise.all([
    getFamilyPortraits(locale, dict),
    getEditionIngredients(locale),
    getPerfumePyramids(locale),
  ]);
  const copy = dict.editions;

  const notes = frequentNotes(
    products.map((product) => {
      const pyramid = cardPyramid(product, pyramids);
      return { topNotes: [...(pyramid?.top ?? [])], heartNotes: [...(pyramid?.heart ?? [])], baseNotes: [...(pyramid?.base ?? [])] };
    }),
  );
  const posters = postersFor(ingredients, products.map((product) => product.slug));
  const groups = (["wear", "layer", "carry", "other"] as const)
    .map((key) => ({ key, items: products.filter((product) => groupOf(product) === key) }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="ground-ivory min-h-screen bg-ground-bg">
      <NavGround ground="ivory" />
      <EditionOpener
        tone="light"
        homeLabel={dict.collections.home}
        eyebrow={copy.profile.eyebrow}
        title={header.name}
        lede={header.description}
        image={{ url: header.bannerUrl, alt: header.bannerAlt }}
        meta={groups.map((group) => ({ label: copy.profile.groups[group.key].sub, value: String(group.items.length) })).slice(0, 3)}
      />
      <FamilyFinder families={families} current={family} tone="light" eyebrow={copy.families.eyebrow} title={null} />
      <NotesTicker notes={notes} tone="light" />

      {groups.length === 0 ? (
        <p className={`py-16 text-center text-sm text-ground-muted ${GUTTER}`}>{dict.collections.empty}</p>
      ) : (
        groups.map((group, index) => (
          <section
            key={group.key}
            className={`${index % 2 ? "ground-stone" : "ground-ivory"} bg-ground-bg py-12 text-ground md:py-20 ${GUTTER}`}
          >
            <div className="mx-auto max-w-350">
              <div className="mb-8 flex items-baseline justify-between gap-4 border-b border-ground-border pb-4 md:mb-12">
                <h2 className="font-heading text-[clamp(1.8rem,3.6vw,3.2rem)] font-normal leading-tight">
                  {copy.profile.groups[group.key].title}
                </h2>
                <p className="text-[11px] uppercase tracking-[0.22em] text-ground-muted">
                  {copy.profile.groups[group.key].sub} · {group.items.length}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-4">
                {group.items.map((product) => (
                  <ProductCard key={product.id} product={product} locale={locale} sizes={CARD_SIZES} />
                ))}
              </div>
            </div>
          </section>
        ))
      )}

      <PosterWall posters={posters} tone="dark" copy={copy.posters} />
      <ServicesStrip tone="light" />
    </div>
  );
}
