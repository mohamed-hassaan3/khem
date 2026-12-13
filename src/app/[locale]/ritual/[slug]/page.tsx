import type { Metadata } from "next";
import { notFound } from "next/navigation";

import NavGround from "@/src/components/NavGround";
import ChromeMarker from "@/src/components/layout/ChromeMarker";
import Reveal from "@/src/components/animation/Reveal";
import ProductBreadcrumb from "@/src/components/ecommerce/ProductBreadcrumb";
import ProductComments from "@/src/components/ecommerce/ProductComments";
import ProductGallery from "@/src/components/ecommerce/ProductGallery";
import ProductIngredients from "@/src/components/ecommerce/ProductIngredients";
import ProductPurchase from "@/src/components/ecommerce/ProductPurchase";
import ProductStory from "@/src/components/ecommerce/ProductStory";
import RelatedProducts from "@/src/components/ecommerce/RelatedProducts";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { jsonLdHtml } from "@/src/lib/json-ld";
import { productGraph } from "@/src/lib/structured-data";
import { getProductRatingSummary, getProductReviewsForMarkup } from "@/src/services/comments";
import { getDeliveryTerms } from "@/src/services/delivery";
import { getIngredientsForProduct } from "@/src/services/content";
import {
  RITUAL_RELATED_KINDS,
  getCollectionBySlug,
  getCollectionShelf,
  getRelatedProductCards,
  getRitualProductBySlug,
  getRitualProductSlugs,
} from "@/src/services/products";

/** ISR, 15 minutes — the same as `/perfume/[slug]`, and for the reason given there. */
export const revalidate = 900;

/**
 * Prerender every locale × product pair. Without it the `[slug]` segment would
 * force the route into dynamic rendering.
 */
export async function generateStaticParams() {
  const slugs = await getRitualProductSlugs();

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
    getRitualProductBySlug(activeLocale, slug),
  ]);

  // An unknown slug renders the 404 below; its metadata falls back to the
  // section's rather than echoing the requested segment back into the page.
  if (!product) {
    return localeMetadata({
      locale: activeLocale,
      path: "/collections",
      title: dict.ritual.meta.title,
      description: dict.ritual.meta.description,
    });
  }

  /*
   * The range in the title (prompts/seo-ai-search.md, D4). A body mist and a
   * hair mist share their product name by design — "ONYX NIGHT" is both — so
   * the name alone gave two pages one title. The collection's own localized
   * name ("Body Mist", "بخّاخ الجسم") tells them apart. A failed read falls
   * back to the name alone.
   */
  const collection = await getCollectionBySlug(activeLocale, product.collectionSlug);
  const title = collection ? `${product.name} ${collection.name}` : product.name;

  return localeMetadata({
    locale: activeLocale,
    path: `/ritual/${product.slug}`,
    title,
    description: product.description,
    ogTitle: `${title} | KHEM`,
    ogDescription: product.description,
  });
}

/**
 * Body care — the body and hair mists — one product at a time.
 *
 * Deliberately the same page as `/perfume/[slug]`, section for section — the
 * gallery, the buy block, the story, the key ingredients, the thread, the
 * related rail — with the **fragrance pyramid** as the single omission. A body
 * mist stores no note tiers (`topNotes` and its siblings are empty for every
 * one of these products), so a pyramid here would be three empty rows under a
 * heading.
 *
 * That it is a separate route rather than a branch inside the perfume page is
 * the same reasoning as `<CategoryView>` beside `<CollectionView>`: the two
 * queries are scoped to different kinds on purpose, so neither URL space can
 * render the other's goods. `getRitualProductBySlug()` 404s a fragrance slug
 * here exactly as `getProductBySlug()` 404s a body-mist slug there.
 */
export default async function RitualPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { locale, slug } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // The segment is untrusted input: it is only ever matched against seeded
  // slugs, and an unknown value 404s rather than falling back to a product the
  // visitor did not ask for.
  const product = await getRitualProductBySlug(activeLocale, slug);
  if (!product) notFound();

  const [dict, collection, related, ingredients] = await Promise.all([
    getDictionary(activeLocale),
    getCollectionBySlug(activeLocale, product.collectionSlug),
    /*
     * The rail draws from the fragrances as well as the ritual goods, so a body
     * mist can offer the eau de parfum it shares a heart with. The kinds are a
     * module constant, never anything derived from the request.
     */
    getRelatedProductCards(activeLocale, product.slug, 4, RITUAL_RELATED_KINDS),
    getIngredientsForProduct(product.slug, activeLocale),
  ]);

  const gallery = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);

  /*
   * The collection is the only thing carrying the kind — `Product` stores a
   * `collectionSlug`, not a kind — and it decides one line of copy. A failed
   * read leaves the page fully renderable on the body-care wording rather than
   * dropping the eyebrow.
   */
  const kind = "BODY" as const;

  /*
   * The trail `<ProductBreadcrumb>` renders below, as data — Home →
   * Collections → collection → product. Shared inputs are what keep the
   * markup and the visible trail from drifting apart.
   */
  /*
   * The shelf the trail and the back link lead to: the collection, or its
   * category when the collection is that category's only one — the page that
   * is canonical for it (`getCollectionShelf()`, prompts/seo-ai-search.md D1).
   */
  const [shelf, rating, delivery, reviews] = await Promise.all([
    collection
      ? getCollectionShelf(activeLocale, collection.slug, collection.name, collection.categorySlug)
      : null,
    // Memoised: `<ProductComments>` reads the same summary in this request.
    getProductRatingSummary(product.slug),
    // For the Offer's shipping — memoised; the layout reads the same terms.
    getDeliveryTerms("ONLINE"),
    // Memoised: `<ProductComments>` renders the same rows.
    getProductReviewsForMarkup(product.slug),
  ]);

  const crumbs = [
    { name: dict.product.home, path: "/" },
    { name: dict.product.collections, path: "/collections" },
    ...(shelf
      ? [{ name: shelf.name, path: `/collections/${shelf.slug}` }]
      : []),
    { name: product.name, path: `/ritual/${product.slug}` },
  ];

  return (
    <div className="ground-ivory min-h-screen">
      {/*
       * `Product` + `Offer` + the trail. The price is the stored EGP
       * figure, never a display-currency conversion — see
       * `src/lib/structured-data.ts`.
       */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(
          productGraph({
            locale: activeLocale,
            product,
            crumbs,
            collectionKind: "BODY",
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
      <ProductBreadcrumb
        locale={activeLocale}
        collection={shelf}
        productName={product.name}
      />

      <section className="grid grid-cols-1 lg:grid-cols-2">
        <ProductGallery images={gallery} productName={product.name} />

        <div className="flex max-w-2xl flex-col gap-7 md:gap-16 px-4 py-14 sm:px-8 lg:px-14 lg:py-20 xl:px-20">
          {/*
            The range eyebrow and the collection eyebrow are one stacked unit,
            not two children of the column.

            `<ProductPurchase>` opens with its own eyebrow, so these two lines
            always print together and must be spaced as a pair. They used to be
            siblings, with the range line pulled down by `-mb-10` to close the
            column's gap — which worked at `md:` (64px gap − 40px = 24px) and
            collided on mobile (28px − 40px = −12px). Wrapping them removes the
            arithmetic: the pair sets its own spacing, and the column's gap
            applies below the unit rather than through the middle of it.
          */}
          <div className="flex flex-col gap-1.5">
            {/* The one thing this page says that the perfume page does not:
                which of the two ranges the object belongs to. */}
            <p className="eyebrow text-ground-accent/55">
              {dict.ritual.eyebrow[kind]}
            </p>

            <ProductPurchase
              product={product}
              collectionName={collection?.name ?? "KHEM"}
              locale={activeLocale}
            />
          </div>

          {product.story ? (
            <Reveal>
              <ProductStory
                story={product.story}
                heading={dict.product.storyHeading}
              />
            </Reveal>
          ) : null}

          {/* No `<ProductPyramid>`: these goods carry no note tiers. */}

          {/* Guarded here too: an empty <Reveal> would still occupy a gap row. */}
          {ingredients.length > 0 ? (
            <Reveal>
              <ProductIngredients
                ingredients={ingredients}
                locale={activeLocale}
              />
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* Self-guarding, like `<ProductIngredients>`: renders nothing when the
          database is unconfigured, and no empty panel when nobody has written
          yet. Its own `Reveal` sits inside, after that guard. */}
      <ProductComments slug={product.slug} locale={activeLocale} />

      <RelatedProducts products={related} locale={activeLocale} />
    </div>
  );
}
