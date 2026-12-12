import "server-only";

import { getSupabasePublic } from "@/src/lib/supabase";
import { productHref } from "@/src/lib/routes";
import type { CollectionKind } from "@/src/types/catalog";

/**
 * Everything `/llms.txt` needs, read strictly (prompts/seo-ai-search.md, D6).
 *
 * The same rules as `src/services/sitemap.ts`, and for the same reason: the
 * file is a map of the shop for machines, and a "successful" one that has lost
 * the catalogue is worse than none. So a missing client, a failed query or an
 * empty catalogue **throws** — a failed regeneration keeps serving the last
 * good file, and a failed build keeps the previous release live.
 *
 * Reads go through the publishable key: row level security decides what is
 * public, so an unpublished article or an archived product cannot appear.
 * English only — the Arabic tree mirrors every path under `/ar`, which the
 * file states once rather than listing every page twice.
 */

export class LlmsDataError extends Error {
  constructor(message: string) {
    super(`[llms.txt] ${message}`);
    this.name = "LlmsDataError";
  }
}

export interface LlmsCategory {
  slug: string;
  name: string;
  description: string;
}

export interface LlmsCollection {
  slug: string;
  name: string;
  description: string;
  categorySlug: string | null;
}

export interface LlmsProduct {
  name: string;
  description: string;
  /** From `productHref()`, the function every link on the site uses. */
  path: string;
  collectionSlug: string;
}

export interface LlmsArticle {
  slug: string;
  title: string;
  excerpt: string;
}

export interface LlmsData {
  categories: LlmsCategory[];
  collections: LlmsCollection[];
  products: LlmsProduct[];
  articles: LlmsArticle[];
}

interface ProductRow {
  slug: string;
  name: string;
  description: string;
  collectionSlug: string;
  collection: { kind: CollectionKind } | null;
}

function fail(query: string, message: string): never {
  throw new LlmsDataError(`${query} failed: ${message}`);
}

export async function getLlmsData(): Promise<LlmsData> {
  const supabase = getSupabasePublic();
  if (!supabase) {
    throw new LlmsDataError(
      "Supabase is not configured. Refusing to publish llms.txt without the catalogue.",
    );
  }

  const [products, collections, categories, articles] = await Promise.all([
    supabase
      .from("Product")
      .select("slug, name, description, collectionSlug, collection:Collection!inner(kind)")
      .eq("isArchived", false)
      .is("deletedAt", null)
      .order("sortOrder"),
    supabase
      .from("Collection")
      .select("slug, name, description, categorySlug")
      .order("sortOrder"),
    supabase
      .from("Category")
      .select("slug, name, description")
      .eq("isEnabled", true)
      .order("sortOrder"),
    supabase
      .from("Article")
      .select("slug, title, excerpt")
      .order("publishedAt", { ascending: false }),
  ]);

  if (products.error) fail("products", products.error.message);
  if (collections.error) fail("collections", collections.error.message);
  if (categories.error) fail("categories", categories.error.message);
  if (articles.error) fail("articles", articles.error.message);

  const productRows = (products.data ?? []) as unknown as ProductRow[];
  if (productRows.length === 0) {
    throw new LlmsDataError("the catalogue returned no products. Refusing to publish llms.txt without them.");
  }

  return {
    categories: (categories.data ?? []) as LlmsCategory[],
    collections: (collections.data ?? []) as LlmsCollection[],
    products: productRows.flatMap((row) =>
      row.collection === null
        ? []
        : [
            {
              name: row.name,
              description: row.description,
              path: productHref({ slug: row.slug, collectionKind: row.collection.kind }),
              collectionSlug: row.collectionSlug,
            },
          ],
    ),
    articles: (articles.data ?? []) as LlmsArticle[],
  };
}
