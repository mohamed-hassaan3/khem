import type { MetadataRoute } from "next";

import { MERCH_PAGE_FACETS } from "@/src/lib/facets";
import { SCENT_PROFILE_SLUGS } from "@/src/lib/scent-profiles";
import { SCENT_FAMILIES_PATH } from "@/src/constants/navigation-pages";
import { LOCALES, localizePath, type Locale } from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { collectionShelfSlug } from "@/src/lib/routes";
import { getSitemapData, type SitemapProduct } from "@/src/services/sitemap";

/**
 * `/sitemap.xml` — every indexable URL, in both languages.
 *
 * Lives at the root of `app/`, not inside `[locale]/`: a metadata file
 * convention is only recognised there, and `src/proxy.ts` already excludes
 * `.xml` from its matcher, so the request is never rewritten into the `/en/*`
 * tree.
 *
 * ## Fresh without a deploy
 *
 * Regenerated in the background at most an hour after the last generation
 * (`revalidate` below), and immediately after any admin write that adds,
 * renames, publishes or archives something: `revalidateSitemap()` in
 * `src/lib/admin/revalidate.ts`. The hour exists for changes that bypass the
 * admin — the Supabase SQL Editor and hand-applied migrations.
 * prompts/seo-sitemap.md, decision 1.
 *
 * ## Never published empty
 *
 * `getSitemapData()` throws instead of degrading (see `src/services/sitemap.ts`
 * for exactly what each failure looks like): a failed `next build` keeps the
 * previous release live, and a failed regeneration serves the last good
 * sitemap or a 500 — never a 200 with only the static pages, which would tell
 * Google the catalogue had vanished.
 *
 * ## Both languages, cross-linked
 *
 * Each route appears **twice** — once as `/path` (English) and once as
 * `/ar/path` — and each entry carries the full `alternates.languages` map
 * including itself. That self-referential, bidirectional shape is what
 * `hreflang` requires: an Arabic URL that names the English one without the
 * English URL naming it back is ignored. The map is built from
 * `localizePath()`, the function the pages use for their own `alternates`, so
 * the two cannot disagree.
 *
 * ## What is deliberately absent
 *
 * `/cart`, `/checkout`, `/account/*`, `/sign-in`, `/sign-up` and `/search`.
 * Personal or transactional surfaces have nothing to index, and `/search`
 * renders `noindex` — a URL that declares itself unindexable has no business
 * here.
 *
 * ## `lastModified`, images and `priority`
 *
 * `lastModified` is set **only where the data carries a real date**, never
 * `new Date()` — a sitemap that claims everything changed on every build
 * teaches Google to ignore its dates:
 *
 * - product pages: `Product.updatedAt`, which the database now maintains on
 *   any change to the product, its photographs, materials or notes
 *   (`supabase/sql/0087_product_updated_at.sql`);
 * - collection and category pages: their own `updatedAt` or their newest
 *   product's, whichever is later — a new perfume changes the shelf;
 * - journal articles: `publishedAt`, and the journal index its newest article;
 * - legal documents: their `updatedAt`.
 *
 * Product entries list their photographs (`<image:image>`), primary first, so
 * Google Images and Shopping can find them.
 *
 * `priority` is relative *within* the site and ignored by Google; it is set
 * because other engines still read it.
 */

/**
 * The backstop window, in seconds. A literal, as Next requires for segment
 * config; the reasoning is above.
 */
export const revalidate = 3600;

/** Absolute URL for a locale-agnostic app path. */
function absolute(locale: Locale, path: string): string {
  return `${SITE_URL}${localizePath(locale, path)}`;
}

/** The `hreflang` map for a path — identical on every locale's entry. */
function alternates(path: string) {
  return {
    languages: {
      en: absolute("en", path),
      ar: absolute("ar", path),
      "x-default": absolute("en", path),
    },
  };
}

/** One sitemap entry per locale for a single app path. */
function localizedEntries(
  path: string,
  options: { priority: number; lastModified?: string; images?: string[] },
): MetadataRoute.Sitemap {
  return LOCALES.map((locale) => ({
    url: absolute(locale, path),
    priority: options.priority,
    ...(options.lastModified ? { lastModified: options.lastModified } : {}),
    ...(options.images && options.images.length > 0 ? { images: options.images } : {}),
    alternates: alternates(path),
  }));
}

/** The later of two ISO timestamps, either of which may be missing. */
function later(a: string | undefined, b: string | undefined): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a) >= Date.parse(b) ? a : b;
}

/** Newest `updatedAt` among a set of products. */
function newest(products: readonly SitemapProduct[]): string | undefined {
  return products.reduce<string | undefined>((acc, product) => later(acc, product.updatedAt), undefined);
}

/**
 * Product priority by page. The fragrances are what the house is searched
 * for; body care and the sets are real products and real entry points, a shade
 * below.
 */
function productPriority(path: string): number {
  return path.startsWith("/perfume/") ? 0.9 : 0.7;
}

/**
 * Static routes and their relative weight.
 *
 * Ordered as they are weighted: the shopfront first, the editorial world
 * second.
 */
const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },

  // Shop
  { path: "/collections", priority: 0.9 },
  { path: "/new-arrival", priority: 0.8 },

  // World of KHEM
  { path: "/heritage", priority: 0.6 },
  { path: "/craftsmanship", priority: 0.6 },
  { path: "/journal", priority: 0.6 },
  { path: "/ingredients", priority: 0.6 },
  { path: "/about", priority: 0.6 },
  { path: "/stockists", priority: 0.6 },
  { path: "/contact", priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, collections, categories, articles, legalDocuments } = await getSitemapData();

  const productsByCollection = new Map<string, SitemapProduct[]>();
  for (const product of products) {
    const list = productsByCollection.get(product.collectionSlug) ?? [];
    list.push(product);
    productsByCollection.set(product.collectionSlug, list);
  }

  const collectionLastModified = new Map(
    collections.map((collection) => [
      collection.slug,
      later(collection.updatedAt, newest(productsByCollection.get(collection.slug) ?? [])),
    ]),
  );

  /*
   * A category page lists its collections' products, so it changes when any of
   * them does.
   */
  const categoryLastModified = (slug: string, own: string): string | undefined =>
    collections
      .filter((collection) => collection.categorySlug === slug)
      .reduce<string | undefined>(
        (acc, collection) => later(acc, collectionLastModified.get(collection.slug)),
        own,
      );

  /*
   * A collection that is the only one in its enabled category is represented
   * by the category page — its own page names the category as canonical
   * (`collectionShelfSlug()`, prompts/seo-ai-search.md D1) — so only the
   * category is listed. Today: `discovery-sets` and `gift-sets`. Its products
   * still date the category through `categoryLastModified` above.
   */
  const enabledCategories = new Set(categories.map((category) => category.slug));
  const hasOwnPage = (collection: (typeof collections)[number]): boolean =>
    collectionShelfSlug(collection, collections, enabledCategories) === collection.slug;

  // The journal index is only as fresh as its newest article.
  const latestArticleDate = articles
    .map((article) => article.publishedAt)
    .reduce<string | undefined>(later, undefined);

  const entries: MetadataRoute.Sitemap = [
    ...STATIC_ROUTES.flatMap(({ path, priority }) =>
      localizedEntries(path, {
        priority,
        lastModified: path === "/journal" ? latestArticleDate : undefined,
      }),
    ),

    /*
     * Every enabled category — the shelves. `/collections/body-care` and its
     * siblings kept their addresses when they became categories
     * (`0046_range_collections.sql`), which is what keeps the legacy 308s in
     * `next.config.ts` landing somewhere real.
     */
    ...categories.flatMap((category) =>
      localizedEntries(`/collections/${category.slug}`, {
        priority: 0.8,
        lastModified: categoryLastModified(category.slug, category.updatedAt),
      }),
    ),

    // Every collection with a page of its own (see `hasOwnPage`). A slug is
    // never both a category and a collection — `0047_reserved_slugs.sql`
    // forbids it — so the two loops cannot emit the same URL twice.
    ...collections.filter(hasOwnPage).flatMap((collection) =>
      localizedEntries(`/collections/${collection.slug}`, {
        priority: 0.8,
        lastModified: collectionLastModified.get(collection.slug),
      }),
    ),

    // The merchandising pages share that URL space without being rows — see
    // `MERCH_PAGE_FACETS` in `src/lib/facets.ts`. No honest single date.
    ...MERCH_PAGE_FACETS.flatMap((facet) =>
      localizedEntries(`/collections/${facet}`, { priority: 0.8 }),
    ),

    // The scent profiles, on the same terms (`src/lib/scent-profiles.ts`).
    ...SCENT_PROFILE_SLUGS.flatMap((profile) =>
      localizedEntries(`/collections/${profile}`, { priority: 0.8 }),
    ),
    // The profiles side by side — "All Scent Profiles".
    ...localizedEntries(SCENT_FAMILIES_PATH, { priority: 0.7 }),

    /*
     * Every live product's detail page — fragrances, body care and sets. The
     * path comes from `productHref()`, the function every link on the site
     * uses, and the query applies the pages' own filters (not archived, not
     * deleted), so nothing here can 404.
     */
    ...products.flatMap((product) =>
      localizedEntries(product.path, {
        priority: productPriority(product.path),
        lastModified: product.updatedAt,
        images: product.images,
      }),
    ),

    // Journal articles. Read through the publishable key, so an unpublished
    // draft is not in this list — the RLS policy on `"Article"` decides what is
    // indexable, exactly as it decides what is readable.
    ...articles.flatMap((article) =>
      localizedEntries(`/journal/${article.slug}`, {
        priority: 0.5,
        lastModified: article.publishedAt,
      }),
    ),

    ...legalDocuments.flatMap((document) =>
      localizedEntries(`/${document.slug}`, {
        priority: 0.3,
        lastModified: document.updatedAt,
      }),
    ),
  ];

  console.info(
    `[sitemap] generated ${entries.length} URLs (${products.length} products, ${collections.length} collections, ${articles.length} articles)`,
  );

  return entries;
}
