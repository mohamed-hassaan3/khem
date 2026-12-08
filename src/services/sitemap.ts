import "server-only";

import { getSupabasePublic } from "@/src/lib/supabase";
import { productHref } from "@/src/lib/routes";
import type { CollectionKind } from "@/src/types/catalog";

/**
 * Everything `/sitemap.xml` needs, read strictly.
 *
 * The catalogue services the pages use (`getProductSlugs()` and friends)
 * degrade on purpose: an error or missing credentials yields `[]`, so a page
 * renders a fallback instead of crashing. That is right for a page and wrong
 * for a sitemap — a "successful" sitemap with only the static pages tells
 * Google every product is gone, and nothing anywhere says so.
 *
 * So this module never degrades. It throws {@link SitemapDataError} when
 * Supabase is not configured, when any query fails, or when the catalogue comes
 * back empty (a live shop has products; zero means a broken read, not an empty
 * shop). What a throw does depends on when it happens
 * (prompts/seo-sitemap.md, decision 6):
 *
 * - during `next build`, the build fails and `deploy.sh` keeps the current
 *   release serving — the deploy log names the reason;
 * - when the hourly window lapses, Next keeps serving the last good sitemap and
 *   logs the error (`pm2 logs khem`);
 * - after an on-demand refresh (`revalidateSitemap()`, i.e. an admin save),
 *   there is no last good copy to fall back on: `/sitemap.xml` answers **500**
 *   until a regeneration succeeds, and recovers on its own. Measured on a
 *   production build, 2026-12-08. A 5xx is what we want here — crawlers treat
 *   it as temporary and keep the URLs they know, where an empty 200 would read
 *   as "everything is gone".
 *
 * Reads go through the publishable key, exactly like the pages: row level
 * security decides what is public, so an unpublished article or an archived
 * product cannot leak into the sitemap.
 */

export class SitemapDataError extends Error {
  constructor(message: string) {
    super(`[sitemap] ${message}`);
    this.name = "SitemapDataError";
  }
}

export interface SitemapProduct {
  /** The detail page, from `productHref()` — the same function every link uses. */
  path: string;
  collectionSlug: string;
  /** `Product.updatedAt`, kept by the database (`0087_product_updated_at.sql`). */
  updatedAt: string;
  /** https image URLs, primary first, then by `sortOrder`. */
  images: string[];
}

export interface SitemapCollection {
  slug: string;
  categorySlug: string | null;
  updatedAt: string;
}

export interface SitemapCategory {
  slug: string;
  updatedAt: string;
}

export interface SitemapArticle {
  slug: string;
  publishedAt: string;
}

export interface SitemapLegalDocument {
  slug: string;
  updatedAt: string;
}

export interface SitemapData {
  products: SitemapProduct[];
  collections: SitemapCollection[];
  categories: SitemapCategory[];
  articles: SitemapArticle[];
  legalDocuments: SitemapLegalDocument[];
}

interface ProductRow {
  slug: string;
  collectionSlug: string;
  updatedAt: string;
  collection: { kind: CollectionKind } | null;
  images: { url: string; isPrimary: boolean; sortOrder: number }[] | null;
}

/** Primary first, then the editor's order; https only. */
function orderedImageUrls(images: ProductRow["images"]): string[] {
  return [...(images ?? [])]
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
    .map((image) => image.url)
    .filter((url) => url.startsWith("https://"));
}

function fail(query: string, message: string): never {
  throw new SitemapDataError(`${query} failed: ${message}`);
}

export async function getSitemapData(): Promise<SitemapData> {
  const supabase = getSupabasePublic();
  if (!supabase) {
    throw new SitemapDataError(
      "Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY). Refusing to publish a sitemap without the catalogue.",
    );
  }

  const [products, collections, categories, articles, legal] = await Promise.all([
    supabase
      .from("Product")
      .select(
        "slug, collectionSlug, updatedAt, collection:Collection!inner(kind), images:ProductImage(url, isPrimary, sortOrder)",
      )
      .eq("isArchived", false)
      .is("deletedAt", null)
      .order("sortOrder"),
    supabase.from("Collection").select("slug, categorySlug, updatedAt").order("sortOrder"),
    supabase.from("Category").select("slug, updatedAt").eq("isEnabled", true).order("sortOrder"),
    supabase.from("Article").select("slug, publishedAt").order("publishedAt", { ascending: false }),
    supabase.from("LegalDocument").select("slug, updatedAt").order("sortOrder"),
  ]);

  if (products.error) fail("products", products.error.message);
  if (collections.error) fail("collections", collections.error.message);
  if (categories.error) fail("categories", categories.error.message);
  if (articles.error) fail("articles", articles.error.message);
  if (legal.error) fail("legal documents", legal.error.message);

  const productRows = (products.data ?? []) as unknown as ProductRow[];
  if (productRows.length === 0) {
    throw new SitemapDataError("the catalogue returned no products. Refusing to publish a sitemap without them.");
  }
  if ((collections.data ?? []).length === 0) {
    throw new SitemapDataError("no collections returned. Refusing to publish a partial sitemap.");
  }

  return {
    products: productRows.flatMap((row) =>
      row.collection === null
        ? []
        : [
            {
              path: productHref({ slug: row.slug, collectionKind: row.collection.kind }),
              collectionSlug: row.collectionSlug,
              updatedAt: row.updatedAt,
              images: orderedImageUrls(row.images),
            },
          ],
    ),
    collections: (collections.data ?? []) as SitemapCollection[],
    categories: (categories.data ?? []) as SitemapCategory[],
    articles: (articles.data ?? []) as SitemapArticle[],
    legalDocuments: (legal.data ?? []) as SitemapLegalDocument[],
  };
}
