import type { Metadata } from "next";
import { notFound } from "next/navigation";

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
import { productHref } from "@/src/lib/routes";
import { getOilsStory, getProductStory, getRitualCompanions } from "@/src/services/product-story";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { jsonLdHtml } from "@/src/lib/json-ld";
import { productGraph } from "@/src/lib/structured-data";
import { SCENT_PROFILE_SLUGS } from "@/src/lib/scent-profiles";
import { getProductRatingSummary, getProductReviewsForMarkup } from "@/src/services/comments";
import { getDeliveryTerms } from "@/src/services/delivery";
import { getIngredientsForProduct } from "@/src/services/content";
import {
  getCollectionBySlug,
  getCollectionShelf,
  getProductBySlug,
  getProductSlugs,
  getProductScentProfileSlugs,
  getRelatedProductCards,
} from "@/src/services/products";

/**
 * ISR, 15 minutes — a backstop, not the freshness mechanism.
 *
 * `src/lib/admin/revalidate.ts` re-renders this page on the catalog write that
 * changes it, `src/actions/checkout.ts` re-renders it when a sale moves the
 * stock, and `src/actions/comments.ts` when a visitor writes on it. The window
 * only has to catch what none of those announce.
 *
 * The window was five minutes. At this site's traffic a page is requested far less often
 * than that, so nearly every request landed past the window and paid for a
 * regeneration: ISR writes tracked page views one-for-one and ran over the
 * Vercel allowance (`prompts/vercel-usage-reduction.md`), so it became an hour.
 * On the VPS a regeneration is one render with no bill attached, and fifteen
 * minutes bounds how long an edit made outside the admin (SQL Editor, a
 * migration) can stay unseen. See `prompts/seo-sitemap.md`.
 */
export const revalidate = 900;

/**
 * Prerender every locale × product pair. Without it the `[slug]` segment would
 * force the route into dynamic rendering.
 */
export async function generateStaticParams() {
  const slugs = await getProductSlugs();

  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

type RouteParams = { locale: string; slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [dict, product] = await Promise.all([
    getDictionary(activeLocale),
    getProductBySlug(activeLocale, slug),
  ]);

  // An unknown slug renders the 404 below; its metadata falls back to the
  // catalog's rather than echoing the requested segment back into the page.
  if (!product) {
    return localeMetadata({
      locale: activeLocale,
      path: "/collections",
      title: dict.collections.meta.title,
      description: dict.collections.meta.description,
    });
  }

  return localeMetadata({
    locale: activeLocale,
    path: `/perfume/${product.slug}`,
    title: product.name,
    description: product.description,
    ogTitle: `${product.name} | KHEM`,
    ogDescription: product.description,
  });
}

/** Product detail page. */
export default async function PerfumePage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { locale, slug } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // The segment is untrusted input: it is only ever matched against seeded
  // slugs, and an unknown value 404s rather than falling back to a product the
  // visitor did not ask for.
  const product = await getProductBySlug(activeLocale, slug);
  if (!product) notFound();

  const [dict, collection, related, ingredients, productProfileSlugs, rating, story, companions, oils, delivery, reviews] =
    await Promise.all([
      getDictionary(activeLocale),
      getCollectionBySlug(activeLocale, product.collectionSlug),
      getRelatedProductCards(activeLocale, product.slug),
      getIngredientsForProduct(product.slug, activeLocale),
      getProductScentProfileSlugs(product.slug),
      // Memoised: `<ProductComments>` reads the same summary in this request.
      getProductRatingSummary(product.slug),
      // The story chapters (prompts/pdp-materials-story.md, Stage B).
      getProductStory(product.slug, activeLocale, product.name),
      getRitualCompanions(product.name, activeLocale),
      getOilsStory(activeLocale),
      // For the Offer's shipping — memoised; the layout reads the same terms.
      getDeliveryTerms("ONLINE"),
      // Memoised: `<ProductComments>` renders the same rows.
      getProductReviewsForMarkup(product.slug),
    ]);

  /*
   * Below the purchase block the page is a sequence of chapters, each present
   * only when it has something to show: a perfume with no film has no film
   * chapter, and the bar above them lists exactly what follows.
   */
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

  const primary = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  const ritualItems: RitualItem[] = [];
  if ((companions.bodyMist || companions.hairMist) && primary) {
    ritualItems.push({
      role: "wear",
      id: product.id,
      name: product.name,
      kind: product.concentration
        ? dict.product.concentrations[product.concentration]
        : dict.product.productTypes.PERFUME,
      href: `/perfume/${product.slug}`,
      imageUrl: primary.url,
      imageAlt: primary.alt,
      priceInCents: product.priceInCents,
      promotion: product.promotion,
      volumeMl: product.volumeMl,
      inventory: product.inventory,
    });
    for (const [role, card] of [
      ["layer", companions.bodyMist],
      ["carry", companions.hairMist],
    ] as const) {
      if (!card) continue;
      ritualItems.push({
        role,
        id: card.id,
        name: card.name,
        kind: card.productType ? dict.product.productTypes[card.productType] : (card.format ?? ""),
        href: productHref({ slug: card.slug, collectionKind: card.collectionKind }),
        imageUrl: card.primaryImage.url,
        imageAlt: card.primaryImage.alt,
        priceInCents: card.priceInCents,
        promotion: card.promotion,
        volumeMl: card.volumeMl,
        inventory: card.inventory,
      });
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

  const gallery = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);

  // One word for the whole bottle, or two — read off the materials it is built
  // on. Empty for a fragrance with nothing catalogued, which drops the section.
  const scentProfiles = SCENT_PROFILE_SLUGS.filter((profile) => productProfileSlugs.includes(profile));

  const tiers = [
    { label: dict.product.topNotes, notes: product.topNotes },
    { label: dict.product.heartNotes, notes: product.heartNotes },
    { label: dict.product.baseNotes, notes: product.baseNotes },
  ];

  /*
   * The breadcrumb trail, built from the same three values `<ProductBreadcrumb>`
   * renders below — Home → Collections → collection → product.
   *
   * Assembled here and passed into the markup rather than derived from the URL,
   * because Google requires that a `BreadcrumbList` describe the trail the
   * reader can actually see. Sharing the inputs is what stops the two drifting:
   * a collection that fails to resolve drops out of both at once.
   */
  /*
   * The shelf the trail and the back link lead to: the collection, or its
   * category when the collection is that category's only one — the page that
   * is canonical for it (`getCollectionShelf()`, prompts/seo-ai-search.md D1).
   */
  const shelf = collection
    ? await getCollectionShelf(activeLocale, collection.slug, collection.name, collection.categorySlug)
    : null;

  const crumbs = [
    { name: dict.product.home, path: "/" },
    { name: dict.product.collections, path: "/collections" },
    ...(shelf
      ? [{ name: shelf.name, path: `/collections/${shelf.slug}` }]
      : []),
    { name: product.name, path: `/perfume/${product.slug}` },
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
            locale: activeLocale,
            product,
            crumbs,
            collectionKind: "FRAGRANCE",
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
      <ProductBreadcrumb
        locale={activeLocale}
        collection={shelf}
        productName={product.name}
      />

      <section className="lg:mx-auto lg:grid lg:max-w-350 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 lg:px-12 lg:pb-8 lg:pt-8 xl:gap-20">
        <ProductGallery images={gallery} productName={product.name} />

        <div className="flex flex-col gap-7 px-4 pt-5 sm:px-8 lg:max-w-130 lg:px-0 lg:pt-0">
          <ProductPurchase
            product={product}
            collectionName={collection?.name ?? "KHEM"}
            locale={activeLocale}
            rating={rating}
            bottleCutout={story.bottleCutout}
          />

          <div className="flex flex-col gap-3">
            <ProductPyramid tiers={tiers} heading={dict.product.pyramidHeading} />
            {scentProfiles.length > 0 ? (
              <ProductScentProfile
                profiles={scentProfiles}
                locale={activeLocale}
              />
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
                <ProductIngredients
                  ingredients={ingredients}
                  locale={activeLocale}
                  showHeading={false}
                />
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
        <ProductComments slug={product.slug} locale={activeLocale} />
      </div>
      {oils ? <OilsJourney id="pdp-oils" story={oils} sealText={copy.seal} /> : null}

      <RelatedProducts products={related} locale={activeLocale} />
    </div>
  );
}
