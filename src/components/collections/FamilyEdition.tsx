import NavGround from "@/src/components/NavGround";
import EditionOpener from "@/src/components/collections/EditionOpener";
import FamilySection from "@/src/components/collections/FamilySection";
import NotesTicker from "@/src/components/collections/NotesTicker";
import PosterWall from "@/src/components/collections/PosterWall";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import { frequentNotes, postersFor } from "@/src/lib/collections/derive";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { cardPyramid } from "@/src/lib/product-card";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";
import { getEditionIngredients } from "@/src/services/collections";
import { getPerfumePyramids } from "@/src/services/products";
import type { CollectionHeader } from "@/src/components/ecommerce/CollectionView";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * A scent family's own page — `/collections/<family>` (D3, reworked D4).
 *
 * Opener → the family's notes on its own ground → the family explorer opened
 * on this family (choosing another swaps only that section; this page's
 * family and its opener stay) → the family's materials → services. With no
 * family (`family === null`) it is `/collections/scent-families`: the five
 * side by side, opened on the first.
 */
export default async function FamilyEdition({
  locale,
  family,
  header,
  products,
}: {
  locale: Locale;
  family: ScentProfileSlug | null;
  header: CollectionHeader;
  products: ProductCardData[];
}) {
  const dict = await getDictionary(locale);
  const [ingredients, pyramids] = await Promise.all([getEditionIngredients(locale), getPerfumePyramids(locale)]);
  const copy = dict.editions;

  const notes = frequentNotes(
    products.map((product) => {
      const pyramid = cardPyramid(product, pyramids);
      return { topNotes: [...(pyramid?.top ?? [])], heartNotes: [...(pyramid?.heart ?? [])], baseNotes: [...(pyramid?.base ?? [])] };
    }),
  );
  const posters = postersFor(ingredients, products.map((product) => product.slug), 8);

  return (
    <div className="ground-ivory min-h-screen bg-ground-bg">
      <NavGround ground="ivory" />
      <EditionOpener
        tone="light"
        homeLabel={dict.collections.home}
        eyebrow={family ? copy.profile.eyebrow : copy.families.eyebrow}
        title={header.name}
        lede={header.description}
        image={{ url: header.bannerUrl, alt: header.bannerAlt }}
        meta={[]}
      />
      {family ? (
        <div className={`ground-family-${family}`}>
          <NotesTicker notes={notes} tone="light" grounded={false} />
        </div>
      ) : null}
      <FamilySection locale={locale} initial={family ?? "oriental"} currentPage={family} />
      <PosterWall posters={posters} tone="dark" copy={copy.posters} />
      <ServicesStrip tone="light" />
    </div>
  );
}
