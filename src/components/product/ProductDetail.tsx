import NavGround from "@/src/components/NavGround";
import ChromeMarker from "@/src/components/layout/ChromeMarker";
import DeliveryReturnsNote from "@/src/components/ecommerce/DeliveryReturnsNote";
import ProductAccordion from "@/src/components/ecommerce/ProductAccordion";
import ProductBreadcrumb from "@/src/components/ecommerce/ProductBreadcrumb";
import ProductComments from "@/src/components/ecommerce/ProductComments";
import ProductGallery from "@/src/components/ecommerce/ProductGallery";
import ProductIngredients from "@/src/components/ecommerce/ProductIngredients";
import ProductPurchase from "@/src/components/ecommerce/ProductPurchase";
import ProductPyramid from "@/src/components/ecommerce/ProductPyramid";
import ProductScentProfile from "@/src/components/ecommerce/ProductScentProfile";
import RelatedProducts from "@/src/components/ecommerce/RelatedProducts";
import ChapterBar, { type Chapter } from "@/src/components/product/ChapterBar";
import OilsJourney from "@/src/components/product/OilsJourney";
import ProductFilm from "@/src/components/product/ProductFilm";
import ProductMaterials from "@/src/components/product/ProductMaterials";
import ProductRitual, { type RitualItem } from "@/src/components/product/ProductRitual";
import ProductStoryBand from "@/src/components/product/ProductStoryBand";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { jsonLdHtml } from "@/src/lib/json-ld";
import { productHref } from "@/src/lib/routes";
import { SCENT_PROFILE_SLUGS } from "@/src/lib/scent-profiles";
import { productGraph } from "@/src/lib/structured-data";
import { getProductRatingSummary, getProductReviewsForMarkup } from "@/src/services/comments";
import { getIngredientsForProduct } from "@/src/services/content";
import { getDeliveryTerms } from "@/src/services/delivery";
import { getOilsStory, getProductStory, getRitualCompanions } from "@/src/services/product-story";
import {
  RITUAL_RELATED_KINDS,
  getCollectionBySlug,
  getCollectionShelf,
  getProductScentProfileSlugs,
  getRelatedProductCards,
} from "@/src/services/products";
import type { Product, ProductCardData } from "@/src/types/catalog";

/**
 * The product detail page — one body for `/perfume/[slug]` and `/ritual/[slug]`.
 *
 * A mist is its perfume in another form: the same notes, the same scent
 * family, the same story chapters, the same delivery row, the same bottle in
 * the bottom bar. The two pages used to be two copies of this layout, and the
 * mist copy fell behind every time the perfume page grew a section
 * (prompts/ritual-pdp-perfume-parity.md). Now there is one.
 *
 * The routes still own their query: `getProductBySlug()` is scoped to
 * FRAGRANCE and `getRitualProductBySlug()` to BODY, so neither URL space can
 * render the other's goods. `kind` is that route's constant, never anything
 * derived from the request, and decides only:
 *   - the URL the trail and the JSON-LD name,
 *   - which kinds the related rail may draw from,
 *   - who fills "Wear it" in the ritual trio — the perfume itself, or, on a
 *     mist's page, the perfume sharing its name.
 *
 * Every chapter below the buy block is present only when it has something to
 * show, and the chapter bar lists exactly what follows.
 */
export default async function ProductDetail({
  locale,
  product,
  kind,
}: {
  locale: Locale;
  product: Product;
  kind: "FRAGRANCE" | "BODY";
}) {
  const [dict, collection, related, ingredients, productProfileSlugs, rating, story, companions, oils, delivery, reviews] =
    await Promise.all([
      getDictionary(locale),
      getCollectionBySlug(locale, product.collectionSlug),
      /*
       * A mist's rail draws from the fragrances as well as the mists, so it can
       * offer the eau de parfum it shares a heart with. A module constant.
       */
      kind === "BODY"
        ? getRelatedProductCards(locale, product.slug, 4, RITUAL_RELATED_KINDS)
        : getRelatedProductCards(locale, product.slug),
      getIngredientsForProduct(product.slug, locale),
      getProductScentProfileSlugs(product.slug),
      // Memoised: `<ProductComments>` reads the same summary in this request.
      getProductRatingSummary(product.slug),
      // The story chapters (prompts/pdp-materials-story.md, Stage B).
      getProductStory(product.slug, locale, product.name),
      getRitualCompanions(product.name, locale),
      getOilsStory(locale),
      // For the Offer's shipping — memoised; the layout reads the same terms.
      getDeliveryTerms("ONLINE"),
      // Memoised: `<ProductComments>` renders the same rows.
      getProductReviewsForMarkup(product.slug),
    ]);

  const notesForTier = {
    TOP: product.topNotes,
    HEART: product.heartNotes,
    BASE: product.baseNotes,
  } as const;
  const notesByTier = Object.fromEntries(
    story.materials.map((material) => [
      material.tier,
      // The featured material leaves the list, matched both ways: "Black Oud"
      // contains "Oud", and "Amber" is contained in "Ambergris".
      notesForTier[material.tier].filter((note) => {
        const n = note.toLowerCase();
        const m = material.ingredient.name.toLowerCase();
        return !n.includes(m) && !m.includes(n);
      }),
    ]),
  ) as Record<"TOP" | "HEART" | "BASE", string[]>;

  const gallery = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);
  const primary = gallery[0];
  const href = productHref({ slug: product.slug, collectionKind: kind });

  /*
   * Wear it · Layer it · Carry it. On a perfume's page the perfume is "wear"
   * and the mists sharing its name follow; on a mist's page the perfume comes
   * from the same lookup, and the page's own mist is already one of the two
   * mists it returned. Shown only when the page's product has a photograph and
   * at least one partner exists.
   */
  const toRitualItem = (role: RitualItem["role"], card: ProductCardData): RitualItem => ({
    role,
    id: card.id,
    name: card.name,
    // A mist names its form ("Body Mist"), not its strength — the mists are
    // Parfum too. Only the perfume's card states a concentration.
    kind:
      card.productType === "PERFUME" && card.concentration
        ? dict.product.concentrations[card.concentration]
        : card.productType
          ? dict.product.productTypes[card.productType]
          : (card.format ?? ""),
    href: productHref({ slug: card.slug, collectionKind: card.collectionKind }),
    imageUrl: card.primaryImage.url,
    imageAlt: card.primaryImage.alt,
    priceInCents: card.priceInCents,
    promotion: card.promotion,
    volumeMl: card.volumeMl,
    inventory: card.inventory,
  });

  const ritualItems: RitualItem[] = [];
  if ((companions.bodyMist || companions.hairMist) && primary) {
    if (kind === "FRAGRANCE") {
      ritualItems.push({
        role: "wear",
        id: product.id,
        name: product.name,
        kind: product.concentration
          ? dict.product.concentrations[product.concentration]
          : dict.product.productTypes.PERFUME,
        href,
        imageUrl: primary.url,
        imageAlt: primary.alt,
        priceInCents: product.priceInCents,
        promotion: product.promotion,
        volumeMl: product.volumeMl,
        inventory: product.inventory,
      });
    } else if (companions.perfume) {
      ritualItems.push(toRitualItem("wear", companions.perfume));
    }
    for (const [role, card] of [
      ["layer", companions.bodyMist],
      ["carry", companions.hairMist],
    ] as const) {
      if (card) ritualItems.push(toRitualItem(role, card));
    }
  }

  const copy = dict.productStory;
  const chapters: Chapter[] = [
    { id: "pdp-story", label: copy.chapters.story },
    ...(story.materials.length > 0 ? [{ id: "pdp-materials", label: copy.chapters.materials }] : []),
    ...(story.filmUrl ? [{ id: "pdp-film", label: copy.chapters.film }] : []),
    ...(ritualItems.length > 1 ? [{ id: "pdp-ritual", label: copy.chapters.ritual }] : []),
    { id: "pdp-reviews", label: copy.chapters.reviews },
    ...(oils ? [{ id: "pdp-oils", label: copy.chapters.oils }] : []),
  ];

  // One word for the whole bottle, or two — read off the materials it is built
  // on. Empty for a product with nothing catalogued, which drops the section.
  const scentProfiles = SCENT_PROFILE_SLUGS.filter((profile) => productProfileSlugs.includes(profile));

  const tiers = [
    { label: dict.product.topNotes, notes: product.topNotes },
    { label: dict.product.heartNotes, notes: product.heartNotes },
    { label: dict.product.baseNotes, notes: product.baseNotes },
  ];

  /*
   * The breadcrumb trail, built from the same values `<ProductBreadcrumb>`
   * renders below — Home → Collections → shelf → product — because Google
   * requires that a `BreadcrumbList` describe the trail the reader can see.
   *
   * The shelf is the collection, or its category when the collection is that
   * category's only one (`getCollectionShelf()`, prompts/seo-ai-search.md D1).
   */
  const shelf = collection
    ? await getCollectionShelf(locale, collection.slug, collection.name, collection.categorySlug)
    : null;

  const crumbs = [
    { name: dict.product.home, path: "/" },
    { name: dict.product.collections, path: "/collections" },
    ...(shelf ? [{ name: shelf.name, path: `/collections/${shelf.slug}` }] : []),
    { name: product.name, path: href },
  ];

  return (
    <div className="ground-ivory min-h-screen">
      {/*
       * `Product`, its `Offer`, and the trail above it.
       *
       * The price is the stored EGP figure — never a display-currency
       * conversion, which would advertise a price the checkout will not honour.
       * See `src/lib/structured-data.ts` for the full reasoning, including why
       * the rating appears only when the page shows one.
       */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(
          productGraph({
            locale,
            product,
            crumbs,
            collectionKind: kind,
            delivery,
            rating,
            reviews,
          }),
        )}
      />

      {/* §13: the product needs room and light. The story block below keeps
          its own dark ground. */}
      <NavGround
        ground="ivory"
        backHref={shelf ? `/collections/${shelf.slug}` : "/collections"}
        backLabel={shelf?.name ?? dict.nav.collections}
      />
      <ChromeMarker kind="purchase" />
      {/*
        Stage 2 (`prompts/storefront-redesign-stage-2.md` D7/D8). Phone: the
        gallery runs full bleed under the 56px header (the back chevron
        replaces the breadcrumb), then the buy block, the fragrance, and the
        long reads folded into rows. Desktop: breadcrumb, then a two-column
        grid in a max-width container, the gallery sticky beside the details.
      */}
      <ProductBreadcrumb locale={locale} collection={shelf} productName={product.name} />

      <section className="lg:mx-auto lg:grid lg:max-w-350 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 lg:px-12 lg:pb-8 lg:pt-8 xl:gap-20">
        <ProductGallery images={gallery} productName={product.name} />

        <div className="flex flex-col gap-7 px-4 pt-5 sm:px-8 lg:max-w-130 lg:px-0 lg:pt-0">
          <ProductPurchase
            product={product}
            collectionName={collection?.name ?? "KHEM"}
            locale={locale}
            rating={rating}
            bottleCutout={story.bottleCutout}
          />

          <div className="flex flex-col gap-3">
            <ProductPyramid tiers={tiers} heading={dict.product.pyramidHeading} />
            {scentProfiles.length > 0 ? (
              <ProductScentProfile profiles={scentProfiles} locale={locale} />
            ) : null}
          </div>

          <div className="-mx-4 px-4 sm:mx-0 sm:px-0">
            {ingredients.length > 0 && story.materials.length === 0 ? (
              <ProductAccordion
                title={
                  ingredients.length === 1
                    ? interpolate(dict.product.keyIngredient, {
                        name: ingredients[0].name,
                      })
                    : dict.product.ingredientsHeading
                }
              >
                <ProductIngredients ingredients={ingredients} locale={locale} showHeading={false} />
              </ProductAccordion>
            ) : null}

            <ProductAccordion title={dict.product.deliveryReturns}>
              <DeliveryReturnsNote />
            </ProductAccordion>
          </div>
        </div>
      </section>

      <ChapterBar chapters={chapters} label={copy.chapters.label} />
      <ProductStoryBand
        id="pdp-story"
        eyebrow={copy.storyEyebrow}
        description={product.description}
        story={product.story}
      />
      {story.materials.length > 0 ? (
        <ProductMaterials id="pdp-materials" materials={story.materials} notesByTier={notesByTier} />
      ) : null}
      {story.filmUrl ? (
        <ProductFilm id="pdp-film" url={story.filmUrl} title={interpolate(copy.filmTitle, { name: product.name })} />
      ) : null}
      {ritualItems.length > 1 ? <ProductRitual id="pdp-ritual" items={ritualItems} /> : null}
      {/*
        * The reviews section pads only its top; the dark oils chapter follows
        * directly now, so the space under the last review is given here.
        */}
      <div id="pdp-reviews" className="scroll-mt-[calc(var(--chrome-h,3.5rem)+3.25rem)] pb-16 lg:pb-24">
        <ProductComments slug={product.slug} locale={locale} />
      </div>
      {oils ? <OilsJourney id="pdp-oils" story={oils} sealText={copy.seal} /> : null}

      <RelatedProducts products={related} locale={locale} />
    </div>
  );
}
