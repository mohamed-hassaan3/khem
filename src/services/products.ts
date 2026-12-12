/**
 * Catalog query layer.
 *
 * Every function here is the seam between the UI and the database. They return
 * exactly the projection the UI consumes, which is what let the catalog move
 * from `src/data/products.ts` into Postgres without a single component or page
 * changing.
 *
 * ## Rules this file keeps
 *
 * - Reads go through {@link getSupabasePublic}, the **publishable** key, so row
 *   level security applies. The policies in `supabase/sql/0001_catalog.sql`
 *   already exclude archived and soft-deleted rows; the explicit filters below
 *   are belt and braces, and neither is trusted alone.
 * - Explicit column lists, never `select('*')`. `ProductCardData` is
 *   deliberately narrow and a list query honours that — and `select('*')` on
 *   `"Product"` would drag a 1536-float embedding into the page payload.
 * - Rows are parsed, never asserted (`src/schemas/db/catalog.ts`). One
 *   malformed row is dropped; it does not blank the grid.
 * - Failure returns `[]` or `null` and logs the provider's message. A database
 *   outage degrades a page to its empty state; it does not 500 the site.
 */

import "server-only";

import { z } from "zod";

import type { Locale } from "@/src/lib/i18n/config";
import { cache } from "react";

import { getSupabaseAdmin, getSupabasePublic } from "@/src/lib/supabase";
import { getProductPromotions } from "@/src/services/marketing";
import type { MerchPageSlug } from "@/src/lib/facets";
import { isScentItem } from "@/src/lib/product-types";
import { accordKey, type NotesPyramid } from "@/src/lib/product-card";
import { resolveList } from "@/src/lib/i18n/resolve";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";
import { collectionShelfSlug, type LinkableProduct } from "@/src/lib/routes";
import {
  CATEGORY_COLUMNS,
  COLLECTION_COLUMNS,
  MERCH_PAGE_COLUMNS,
  PRODUCT_CARD_COLUMNS,
  PRODUCT_WITH_IMAGES_COLUMNS,
  SCENT_PROFILE_COLUMNS,
  parseList,
  toCategory,
  toCollection,
  toDetailPageTarget,
  toMerchPage,
  toProduct,
  toScentProfile,
  toProductCard,
} from "@/src/schemas/db/catalog";
import { BOUTIQUE_SETTING_COLUMNS, toBoutiqueSetting } from "@/src/schemas/db/directory";
import type {
  Category,
  Collection,
  CollectionKind,
  MerchPage,
  Product,
  ProductCardData,
  ScentProfile,
} from "@/src/types/catalog";

/** One log shape for the whole module: provider message, never row contents. */
function logFailure(query: string, message: string): void {
  console.error(`[catalog] ${query} failed: ${message}`);
}

/**
 * The collection kinds served by `/ritual/[slug]`.
 *
 * Body care and home fragrance are one page shape — three photographs, three
 * captions, a story, a buy block — so they share one route, and the kind only
 * decides which eyebrow it opens with.
 *
 * Typed as `CollectionKind[]` rather than left to inference so a renamed member
 * of the union is a compile error here, in the file that queries on it.
 */
const RITUAL_KINDS: readonly CollectionKind[] = ["BODY"];

/**
 * The collection kinds served by `/set/[slug]`.
 *
 * Discovery and gift sets are one page shape — a boxed composition, a contents
 * list, a story, a buy block — so they share one route the way body care and
 * home fragrance share `/ritual/[slug]`.
 */
const SET_KINDS: readonly CollectionKind[] = ["DISCOVERY", "GIFT"];

/**
 * Every kind with a detail page of its own.
 *
 * The query-side statement of `hasDetailPage()` in `src/lib/routes.ts`, and the
 * two must agree: this is what decides whether a slug can be commented on and
 * what a related rail is allowed to link to.
 *
 * The sets used to be absent, because they sold from a category grid and had
 * nowhere for a comment to appear. They have `/set/[slug]` now, so all five
 * kinds are here and this list is the union — which is the shape it should have
 * had all along, and the reason it is spelled out rather than replaced by a
 * `true`: a sixth kind must still make a decision here.
 */
const DETAIL_PAGE_KINDS: readonly CollectionKind[] = [
  "FRAGRANCE",
  ...RITUAL_KINDS,
  ...SET_KINDS,
];

/**
 * What a ritual page's related rail may draw from.
 *
 * Deliberately identical to {@link DETAIL_PAGE_KINDS} rather than an alias of
 * it: a rail may only ever offer pages that exist, so if a sixth kind gains a
 * detail page these should move together — but they answer different questions,
 * and collapsing them would hide the day one needs to change without the other.
 *
 * A body mist's neighbours are its own hair-mist twin, the other mists, and
 * the eau de parfum it was drawn from. `related_products()` breaks ties toward
 * the same kind first, so the rail opens on the shelf the visitor is standing
 * at before it reaches across to the perfumes.
 */
export const RITUAL_RELATED_KINDS: readonly CollectionKind[] = [
  "FRAGRANCE",
  ...RITUAL_KINDS,
];

/**
 * What a set page's related rail may draw from.
 *
 * The fragrances first — a discovery set exists to introduce them, so the
 * neighbour a visitor most wants next is a full bottle of something in the box
 * — and the other sets, so gifting can be compared. `related_products()` breaks
 * ties toward the same kind, which puts the other sets first on a gift page and
 * lets the perfumes follow.
 *
 * The ritual goods are deliberately absent: a body mist is neither what a
 * discovery set contains nor an alternative to one.
 */
export const SET_RELATED_KINDS: readonly CollectionKind[] = [
  "FRAGRANCE",
  ...SET_KINDS,
];

/**
 * Collections shown on the home page.
 *
 * Ordered by `sortOrder`, not by name: the seed order is editorial — Signature
 * reads before Noir because that is the story, not the alphabet.
 */
export async function getFeaturedCollections(
  locale: Locale,
): Promise<Collection[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  /*
   * `Product(id)` rides along in the same read: the home rail prints "9
   * pieces" under each collection. The anon role's RLS policy already returns
   * only purchasable products (not archived, not deleted), so the ids are the
   * count. Not `Product(count)`: the aggregate needs a table-wide SELECT grant,
   * and anon holds column grants only.
   */
  const { data, error } = await supabase
    .from("Collection")
    .select(`${COLLECTION_COLUMNS}, Product(id)`)
    .eq("isFeatured", true)
    .order("sortOrder");

  if (error) {
    logFailure("getFeaturedCollections", error.message);
    return [];
  }

  return parseList(data, (row) => {
    const collection = toCollection(row, locale);
    if (!collection) return null;
    const counted = productCountSchema.safeParse(row);
    return counted.success
      ? { ...collection, productCount: counted.data.Product.length }
      : collection;
  });
}

/** The `Product(id)` embed: one entry per purchasable product. */
const productCountSchema = z.object({
  Product: z.array(z.object({ id: z.string() })),
});

/**
 * Every category the house offers, in curated order.
 *
 * Disabled categories are dropped here rather than at each call site: a
 * category switched off is one the storefront must stop offering everywhere at
 * once, and leaving that to be remembered per surface is how one grid keeps
 * printing a shelf the menu has withdrawn. The dashboard reads its own list —
 * see `src/services/admin/catalog.ts` — because it must still show what it can
 * switch back on.
 */
export async function getCategories(locale: Locale): Promise<Category[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Category")
    .select(CATEGORY_COLUMNS)
    .eq("isEnabled", true)
    .order("sortOrder");

  if (error) {
    logFailure("getCategories", error.message);
    return [];
  }

  return parseList(data, (row) => toCategory(row, locale));
}

/**
 * A single category by slug, or `null` so the route can call `notFound()`.
 *
 * A disabled category answers `null` too: its page is withdrawn along with its
 * menu entries, which is what switching it off means.
 */
export async function getCategoryBySlug(
  locale: Locale,
  slug: string,
): Promise<Category | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Category")
    .select(CATEGORY_COLUMNS)
    // Parameterised by the client, never interpolated into SQL.
    .eq("slug", slug)
    .eq("isEnabled", true)
    .maybeSingle();

  if (error) {
    logFailure("getCategoryBySlug", error.message);
    return null;
  }

  return toCategory(data, locale);
}

/**
 * The collections standing under one category, in their curated order.
 *
 * What a category page lists above its grid, and what the Nav prints inside a
 * disclosure.
 */
export async function getCollectionsByCategory(
  locale: Locale,
  categorySlug: string,
): Promise<Collection[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Collection")
    .select(COLLECTION_COLUMNS)
    .eq("categorySlug", categorySlug)
    .order("sortOrder");

  if (error) {
    logFailure("getCollectionsByCategory", error.message);
    return [];
  }

  return parseList(data, (row) => toCollection(row, locale));
}

/**
 * Every product beneath a category — through its collections, not around them.
 *
 * A product points at a collection and a collection points at a category, so
 * this is one join rather than a second edge on `"Product"` that would have to
 * be kept in step with the first. PostgREST expresses it as a filter on the
 * embedded parent, and `!inner` is what makes it a join rather than a left
 * join returning every product with a null collection attached.
 *
 * This is what keeps `/collections/body-care` showing the same four mists it
 * showed when it was a collection of its own: the products moved down one
 * level, and the page reaches through.
 */
export async function getProductCardsByCategory(
  locale: Locale,
  categorySlug: string,
): Promise<ProductCardData[]> {
  const query = cardQuery();
  if (!query) return [];

  return toCards(
    locale,
    "getProductCardsByCategory",
    // The embed is aliased `collection:` in `PRODUCT_CARD_COLUMNS`, and a
    // filter on an embedded resource is addressed by its alias.
    await query.eq("collection.categorySlug", categorySlug).order("sortOrder"),
  );
}

/**
 * Every collection, of every kind. Used where the caller genuinely means all of
 * them — resolving a stored cart line, for instance.
 */
export async function getCollections(locale: Locale): Promise<Collection[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Collection")
    .select(COLLECTION_COLUMNS)
    .order("sortOrder");

  if (error) {
    logFailure("getCollections", error.message);
    return [];
  }

  return parseList(data, (row) => toCollection(row, locale));
}

/** The page that stands for a collection: its own, or its category's. */
export interface CollectionShelf {
  slug: string;
  name: string;
}

/**
 * Which `/collections/*` page represents a collection
 * (`prompts/seo-ai-search.md`, D1).
 *
 * The rule is `collectionShelfSlug()` in `src/lib/routes.ts`; today it folds
 * `discovery-sets` into `discovery` and `gift-sets` into `gift-set`
 * (`0046_range_collections.sql`). The collection page still renders; it just
 * names the category as its canonical. This adds the category's name, for the
 * breadcrumb and the back link.
 *
 * Degrades to the collection itself on any failed read — a self-canonical is
 * the safe answer when the category cannot be seen.
 */
export const getCollectionShelf = cache(async function getCollectionShelf(
  locale: Locale,
  collectionSlug: string,
  collectionName: string,
  categorySlug: string,
): Promise<CollectionShelf> {
  const own = { slug: collectionSlug, name: collectionName };

  const [category, siblings] = await Promise.all([
    getCategoryBySlug(locale, categorySlug),
    getCollectionsByCategory(locale, categorySlug),
  ]);

  const shelf = collectionShelfSlug(
    { slug: collectionSlug, categorySlug },
    // A failed sibling read returns `[]`, which keeps the collection its own page.
    siblings.some((sibling) => sibling.slug === collectionSlug) ? siblings : [],
    new Set(category ? [category.slug] : []),
  );

  return category && shelf === category.slug
    ? { slug: category.slug, name: category.name }
    : own;
});

/**
 * Fragrance collections only — what the search panel offers to browse.
 *
 * Body care, home fragrance and the sets are collections too, and since their
 * category routes were folded into `/collections/[slug]` they sit beside
 * Signature and Noir in the tab bar. They are still not chapters of the perfume
 * library, which is what this narrower list means.
 */
export async function getFragranceCollections(
  locale: Locale,
): Promise<Collection[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Collection")
    .select(COLLECTION_COLUMNS)
    .eq("kind", "FRAGRANCE")
    .order("sortOrder");

  if (error) {
    logFailure("getFragranceCollections", error.message);
    return [];
  }

  return parseList(data, (row) => toCollection(row, locale));
}

/**
 * A single collection by slug. Returns `null` when absent so the route can call
 * `notFound()` rather than throwing (AGENTS.md §1.7).
 */
export async function getCollectionBySlug(
  locale: Locale,
  slug: string,
): Promise<Collection | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Collection")
    .select(COLLECTION_COLUMNS)
    // Parameterised by the client, never interpolated into SQL.
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    logFailure("getCollectionBySlug", error.message);
    return null;
  }

  return toCollection(data, locale);
}

/**
 * The stored presentation of a merchandising page.
 *
 * `null` when there is no row, when the row cannot be parsed, or when the read
 * fails — and the route treats all three the same way, by falling back to the
 * dictionary copy and the banner constants it used before this table existed.
 * That is deliberate: the Nav links straight at these pages, so one must never
 * fail to render because a table is empty.
 */
export async function getMerchPage(
  locale: Locale,
  facet: MerchPageSlug,
): Promise<MerchPage | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("MerchPage")
    .select(MERCH_PAGE_COLUMNS)
    // Parameterised by the client, and already narrowed to the two-member
    // union by `parseMerchPageFacet()` before it reaches here.
    .eq("slug", facet)
    .maybeSingle();

  if (error) {
    logFailure("getMerchPage", error.message);
    return null;
  }

  return toMerchPage(data, locale);
}

/**
 * The stored presentation of a scent-profile page.
 *
 * `null` on a missing row, an unparseable row, or a failed read — the route
 * treats all three alike and falls back to the dictionary copy and the constants
 * in `src/lib/scent-profiles.ts`, for the reason {@link getMerchPage} gives: the
 * Nav links straight at these five pages, so one must never fail to render
 * because a table is empty.
 */
export async function getScentProfile(
  locale: Locale,
  slug: ScentProfileSlug,
): Promise<ScentProfile | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("ScentProfile")
    .select(SCENT_PROFILE_COLUMNS)
    // Parameterised by the client, and already narrowed to the five-member
    // union by `parseScentProfileSlug()` before it reaches here.
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    logFailure("getScentProfile", error.message);
    return null;
  }

  return toScentProfile(data, locale);
}

export async function getProductScentProfileSlugs(productSlug: string): Promise<string[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("ScentProfileProduct")
    .select("profileSlug")
    .eq("productSlug", productSlug);

  if (error) {
    logFailure("getProductScentProfileSlugs", error.message);
    return [];
  }

  return (data ?? []).flatMap((row) => typeof row.profileSlug === "string" ? [row.profileSlug] : []);
}

/**
 * Card projections for a scent-profile page.
 *
 * Every kind, not fragrances alone: an ingredient can be used in a body oil or
 * a candle, and a cedar candle is woody by the same rule a cedar perfume is.
 * Catalogue order is preserved — `sortOrder`, like every other listing — so the
 * profile pages read in the same sequence as the collections they draw from.
 */
export async function getProductCardsByScentProfile(
  locale: Locale,
  profileSlug: ScentProfileSlug,
): Promise<ProductCardData[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];
  const { data: memberships, error } = await supabase
    .from("ScentProfileProduct")
    .select("productSlug, sortOrder")
    .eq("profileSlug", profileSlug)
    .order("sortOrder");
  if (error) {
    logFailure("getProductCardsByScentProfile", error.message);
    return [];
  }
  const orderedSlugs = (memberships ?? []).flatMap((row) => typeof row.productSlug === "string" ? [row.productSlug] : []);
  if (orderedSlugs.length === 0) return [];

  const query = cardQuery();
  if (!query) return [];

  const cards = await toCards(
    locale,
    "getProductCardsByScentProfile",
    await query.in("slug", orderedSlugs),
  );

  const bySlug = new Map(cards.filter((card) =>
    isScentItem({
      productType: card.productType,
      collectionKind: card.collectionKind,
    }),
  ).map((card) => [card.slug, card]));
  return orderedSlugs.flatMap((productSlug) => {
    const card = bySlug.get(productSlug);
    return card ? [card] : [];
  });
}


/**
 * The base card select: published products with their parent collection and
 * their gallery. Filters are appended by the caller, `.order()` last — the
 * builder stops accepting `.eq()` once a transform has been applied.
 *
 * Returns `null` when Supabase is unconfigured, which every caller reads as
 * "render the empty state".
 */
function cardQuery() {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  return supabase
    .from("Product")
    .select(PRODUCT_CARD_COLUMNS)
    .eq("isArchived", false)
    .is("deletedAt", null);
}

/**
 * Shared tail: log a failure as `[]`, parse a success into cards.
 *
 * Every card projection in this module funnels through here, which is why the
 * promotion map is fetched *here* rather than in each of the five callers — a
 * grid that forgot to ask would print list prices beside a checkout charging
 * campaign ones, and there is now no place to forget. `getProductPromotions()`
 * is request-memoised, so five grids on one page are one query.
 */
async function toCards(
  locale: Locale,
  label: string,
  result: { data: unknown[] | null; error: { message: string } | null },
): Promise<ProductCardData[]> {
  if (result.error) {
    logFailure(label, result.error.message);
    return [];
  }

  const [promotions, bestSellers] = await Promise.all([
    getProductPromotions(locale),
    getBestSellerSlugs(),
  ]);

  /*
   * "Best seller" is decided by sales, not by the stored switch alone (see
   * `getBestSellerSlugs`). Overriding it here, on every card, is what keeps
   * the card's tag, the Best Sellers page (which filters on this field) and
   * the home band telling the same story.
   */
  return parseList(result.data, (row) => {
    const card = toProductCard(row, locale, promotions);
    return card ? { ...card, isBestseller: bestSellers.has(card.slug) } : null;
  });
}

/* ── Accord pyramids (product card v2) ───────────────────────────────── */

/**
 * Every live perfume's notes pyramid, keyed by `accordKey(name)` — what a
 * mist with no notes of its own borrows on its card's back (`cardPyramid()`).
 *
 * One small query per request (`cache`), however many cards the page prints,
 * so no card list query had to grow for it. An error yields an empty map: the
 * mist's back then shows its description, as it did before.
 */
export const getPerfumePyramids = cache(async function getPerfumePyramids(
  locale: Locale,
): Promise<ReadonlyMap<string, NotesPyramid>> {
  const supabase = getSupabasePublic();
  if (!supabase) return new Map();

  const { data, error } = await supabase
    .from("Product")
    .select("name, topNotes, topNotes_ar, heartNotes, heartNotes_ar, baseNotes, baseNotes_ar")
    .eq("productType", "PERFUME")
    .eq("isArchived", false)
    .is("deletedAt", null);

  if (error) {
    logFailure("getPerfumePyramids", error.message);
    return new Map();
  }

  const map = new Map<string, NotesPyramid>();
  for (const row of data ?? []) {
    const parsed = perfumePyramidRowSchema.safeParse(row);
    if (!parsed.success) continue;
    const r = parsed.data;
    const pyramid: NotesPyramid = {
      top: resolveList(r.topNotes, r.topNotes_ar, locale),
      heart: resolveList(r.heartNotes, r.heartNotes_ar, locale),
      base: resolveList(r.baseNotes, r.baseNotes_ar, locale),
    };
    const key = accordKey(r.name);
    // First perfume of a name wins; two live perfumes sharing one is a data error.
    if (pyramid.top.length + pyramid.heart.length + pyramid.base.length > 0 && !map.has(key)) {
      map.set(key, pyramid);
    }
  }
  return map;
});

const notesColumn = z.array(z.string()).nullable().transform((v) => v ?? []);
const perfumePyramidRowSchema = z.object({
  name: z.string(),
  topNotes: notesColumn,
  topNotes_ar: z.array(z.string()).nullable(),
  heartNotes: notesColumn,
  heartNotes_ar: z.array(z.string()).nullable(),
  baseNotes: notesColumn,
  baseNotes_ar: z.array(z.string()).nullable(),
});

/* ── Best sellers ─────────────────────────────────────────────────────── */

/** How far back sales count. Recent enough to follow taste, long enough to be stable. */
const BEST_SELLER_WINDOW_DAYS = 90;

/** How many products the sales ranking names. */
const BEST_SELLER_COUNT = 8;

const bestSellerRowSchema = z.object({
  productSlug: z.string(),
  units: z.number().int(),
});

/**
 * The house's best sellers, decided by what actually sells.
 *
 * 1. Units sold per product over the last `BEST_SELLER_WINDOW_DAYS`, counted
 *    by `sales_ledger_by_product` — the same function and the same rules as
 *    the admin Sales dashboard (cancelled and refunded orders do not count;
 *    online and boutique sales both do). The top `BEST_SELLER_COUNT`.
 * 2. Topped up with the products switched on in Admin → Products → "Best
 *    seller", in their sort order, until the list is full.
 * 3. With no sales at all in the window (a new shop, or sales reset), the
 *    admin switch alone decides, exactly as it did before.
 *
 * Read with the service client because order lines are private; only product
 * slugs leave this function. Memoised per request, and the pages that show it
 * are ISR, so it is computed at regeneration, not per visitor. Any failure
 * degrades to the admin switch.
 */
export const getBestSellerSlugs = cache(async function getBestSellerSlugs(): Promise<
  Set<string>
> {
  const flagged = await getFlaggedBestSellerSlugs();

  const admin = getSupabaseAdmin();
  if (!admin) return new Set(flagged);

  try {
    const from = new Date(
      Date.now() - BEST_SELLER_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();
    const { data, error } = await admin.rpc("sales_ledger_by_product", {
      p_from: from,
      p_limit: 100,
    });
    if (error) {
      logFailure("getBestSellerSlugs", error.message);
      return new Set(flagged);
    }

    // The function orders by revenue; rank by units, revenue breaking ties
    // (`sort` is stable, so the incoming order is the tie-break).
    const ranked = parseList(data as unknown[] | null, (row) => {
      const parsed = bestSellerRowSchema.safeParse(row);
      return parsed.success && parsed.data.units > 0 ? parsed.data : null;
    })
      .sort((a, b) => b.units - a.units)
      .map((row) => row.productSlug);

    if (ranked.length === 0) return new Set(flagged);

    const chosen = new Set(ranked.slice(0, BEST_SELLER_COUNT));
    for (const slug of flagged) {
      if (chosen.size >= BEST_SELLER_COUNT) break;
      chosen.add(slug);
    }
    return chosen;
  } catch (cause) {
    logFailure(
      "getBestSellerSlugs",
      cause instanceof Error ? cause.message : "unknown error",
    );
    return new Set(flagged);
  }
});

/** The admin "Best seller" switch, in sort order. Purchasable products only (RLS). */
const getFlaggedBestSellerSlugs = cache(async function getFlaggedBestSellerSlugs(): Promise<
  string[]
> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("Product")
    .select("slug")
    .eq("isBestseller", true)
    .order("sortOrder");
  if (error) {
    logFailure("getFlaggedBestSellerSlugs", error.message);
    return [];
  }
  return parseList(data, (row) => {
    const parsed = z.object({ slug: z.string() }).safeParse(row);
    return parsed.success ? parsed.data.slug : null;
  });
});

/**
 * Card projections for a collection listing. Omitting `collectionSlug` returns
 * the whole catalog, which is what `/collections` renders.
 */
export async function getProductCardsByCollection(
  locale: Locale,
  collectionSlug?: string,
): Promise<ProductCardData[]> {
  /*
   * Omitting the slug deliberately returns EVERY kind, not just fragrances:
   * `/cart` and the cart panel resolve persisted ids against this projection,
   * and a body-care line whose id is missing from it would silently vanish
   * from the visitor's bag.
   */
  const query = cardQuery();
  if (!query) return [];

  const scoped =
    collectionSlug === undefined
      ? query
      : query.eq("collectionSlug", collectionSlug);

  return toCards(
    locale,
    "getProductCardsByCollection",
    await scoped.order("sortOrder"),
  );
}

/**
 * The entire catalog as cards — every kind — for the `/collections` overview.
 *
 * That page is the one screen a visitor can reach every product from, so it
 * deliberately crosses the fragrance boundary the rest of the fragrance
 * surfaces hold: body care, home fragrance, discovery sets, and gift sets all
 * appear, reachable through the facet chips. Each collection's own page under
 * `/collections/[slug]` stays the canonical place to buy from — a card here
 * links back to it via `productHref()` — so no second checkout URL is created.
 */
export async function getCatalogProductCards(
  locale: Locale,
): Promise<ProductCardData[]> {
  const query = cardQuery();
  if (!query) return [];

  return toCards(locale, "getCatalogProductCards", await query.order("sortOrder"));
}

/**
 * The fragrances flagged as new, for the `/new-arrival` showroom.
 *
 * Returns full `Product` rows rather than card projections: each arrival gets
 * an editorial panel carrying its story and its complete note pyramid, which is
 * exactly what the narrow card projection omits.
 *
 * Fragrances only — the panel links to a detail page, and body care, home
 * fragrance, and sets have none.
 */
export async function getNewArrivals(locale: Locale): Promise<Product[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Product")
    .select(`${PRODUCT_WITH_IMAGES_COLUMNS}, collection:Collection!inner(kind)`)
    .eq("collection.kind", "FRAGRANCE")
    .contains("tags", ["NEW_ARRIVAL"])
    .eq("isArchived", false)
    .is("deletedAt", null)
    .order("sortOrder");

  if (error) {
    logFailure("getNewArrivals", error.message);
    return [];
  }

  const promotions = await getProductPromotions(locale);

  return parseList(data, (row) =>
    toProduct(row, locale, promotions),
  );
}

/**
 * Best sellers for the home band — fragrances only, in best-seller rank (see
 * `getBestSellerSlugs`), whatever sells among candles and mists.
 */
export async function getFeaturedProducts(
  locale: Locale,
  limit = 4,
): Promise<ProductCardData[]> {
  const query = cardQuery();
  if (!query) return [];

  // Ranked by `getBestSellerSlugs()` (sales first, then the admin switch);
  // fragrances only, in that rank.
  const ranked = [...(await getBestSellerSlugs())];
  if (ranked.length === 0) return [];

  const cards = await toCards(
    locale,
    "getFeaturedProducts",
    await query.eq("collection.kind", "FRAGRANCE").in("slug", ranked),
  );

  return cards
    .sort((a, b) => ranked.indexOf(a.slug) - ranked.indexOf(b.slug))
    .slice(0, limit);
}

/**
 * A single **fragrance** by slug — the detail page's query. Returns `null` when
 * absent so the route can call `notFound()` rather than throwing
 * (AGENTS.md §1.7).
 *
 * Scoped to `FRAGRANCE` for the same reason `getProductSlugs()` is: body care,
 * home fragrance, and discovery sets have no detail page, so
 * `/perfume/amber-room-spray` must 404 rather than render a PDP with an empty
 * pyramid — a URL no link on the site ever produces.
 */
export async function getProductBySlug(
  locale: Locale,
  slug: string,
): Promise<Product | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Product")
    .select(`${PRODUCT_WITH_IMAGES_COLUMNS}, collection:Collection!inner(kind)`)
    .eq("slug", slug)
    .eq("collection.kind", "FRAGRANCE")
    .eq("isArchived", false)
    .is("deletedAt", null)
    .maybeSingle();

  if (error) {
    logFailure("getProductBySlug", error.message);
    return null;
  }

  return toProduct(data, locale, await getProductPromotions(locale));
}

/**
 * A single **ritual** product by slug — the body-care and home-fragrance detail
 * page (`/ritual/[slug]`). Returns `null` when absent so the route can call
 * `notFound()` rather than throwing (AGENTS.md §1.7).
 *
 * A separate function rather than a widened {@link getProductBySlug}, and the
 * `in` filter is the reason: each detail page is scoped to the kinds it can
 * actually render. A fragrance under `/ritual/…` would print a triptych with no
 * captions and no pyramid at all; a body mist under `/perfume/…` would print an
 * empty pyramid. Both are 404s, and one URL space per page shape is what keeps
 * them that way.
 *
 * Discovery and gift sets are deliberately absent: they sell a boxed
 * composition from `<DiscoverySetCard>` on their category page and have no
 * detail page — `productHref()` still routes them there.
 */
export async function getRitualProductBySlug(
  locale: Locale,
  slug: string,
): Promise<Product | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Product")
    .select(`${PRODUCT_WITH_IMAGES_COLUMNS}, collection:Collection!inner(kind)`)
    .eq("slug", slug)
    .in("collection.kind", RITUAL_KINDS)
    .eq("isArchived", false)
    .is("deletedAt", null)
    .maybeSingle();

  if (error) {
    logFailure("getRitualProductBySlug", error.message);
    return null;
  }

  return toProduct(data, locale, await getProductPromotions(locale));
}

/**
 * A single **set** by slug — the discovery and gift detail page
 * (`/set/[slug]`). Returns `null` when absent so the route can call
 * `notFound()` rather than throwing (AGENTS.md §1.7).
 *
 * A separate function rather than a widened {@link getRitualProductBySlug},
 * and the `in` filter is the reason: each detail page is scoped to the kinds it
 * can actually render, so `/set/<a-perfume>` and `/perfume/<a-set>` are both
 * 404s at the query rather than pages that render the wrong shape. One URL
 * space per page shape is what keeps them that way.
 */
export async function getSetProductBySlug(
  locale: Locale,
  slug: string,
): Promise<Product | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Product")
    .select(`${PRODUCT_WITH_IMAGES_COLUMNS}, collection:Collection!inner(kind)`)
    .eq("slug", slug)
    .in("collection.kind", SET_KINDS)
    .eq("isArchived", false)
    .is("deletedAt", null)
    .maybeSingle();

  if (error) {
    logFailure("getSetProductBySlug", error.message);
    return null;
  }

  return toProduct(data, locale, await getProductPromotions(locale));
}

/**
 * Every discovery and gift-set slug, for `/set/[slug]`'s
 * `generateStaticParams` and for the sitemap.
 *
 * The list twin of {@link getSetProductBySlug}, scoped by the same `in` filter
 * — so the routes that get prerendered are exactly the routes that resolve, and
 * nothing in the sitemap can 404.
 */
export async function getSetProductSlugs(): Promise<string[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Product")
    .select("slug, collection:Collection!inner(kind)")
    .in("collection.kind", SET_KINDS)
    .eq("isArchived", false)
    .is("deletedAt", null)
    .order("sortOrder");

  if (error) {
    logFailure("getSetProductSlugs", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) => (typeof row.slug === "string" ? row.slug : null))
    .filter((slug): slug is string => slug !== null);
}

/**
 * Where a product's detail page is, by slug — or `null` when it has none.
 *
 * The lookup a *page-agnostic* caller needs, and `actions/comments.ts` is the
 * one that exists. It is not {@link getProductBySlug}, which is
 * fragrance-scoped by design: validating a comment through that rejected every
 * body-care and home-fragrance slug with `slugInvalid` the moment
 * `/ritual/[slug]` began rendering the form.
 *
 * Returns a {@link LinkableProduct} rather than a `Product` because that is
 * genuinely all the caller wants — does this exist, and which page does it live
 * on. Selecting a full row with its gallery to answer an existence check would
 * be the over-selection this file's header rules out, on a write path at that.
 *
 * Still scoped, not unscoped: a slug whose kind has no detail page is rejected
 * as firmly as an unknown one, because there would be no page for the comment
 * to appear on. That is the same rule as `hasDetailPage()`, asked of the
 * database. All five kinds qualify today — the sets joined when `/set/[slug]`
 * landed — but the scoping stays, because a sixth kind should have to opt in.
 */
export async function getDetailPageTarget(
  slug: string,
): Promise<LinkableProduct | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("Product")
    .select("slug, collection:Collection!inner(kind)")
    .eq("slug", slug)
    .in("collection.kind", DETAIL_PAGE_KINDS)
    .eq("isArchived", false)
    .is("deletedAt", null)
    .maybeSingle();

  if (error) {
    logFailure("getDetailPageTarget", error.message);
    return null;
  }

  // The embed arrives as an object or a single-element array depending on how
  // PostgREST resolves the relationship; `detailPageTargetSchema` accepts both
  // and rejects anything else rather than asserting a shape onto `unknown`.
  return toDetailPageTarget(data);
}

/**
 * The fragrance given the full-bleed feature section on the home page.
 *
 * Which one that is now lives in `"BoutiqueSetting"."featuredProductSlug"`
 * rather than in a constant — it is a merchandising decision, and merchandising
 * decisions should not require a deploy.
 */
export async function getFeaturedProduct(locale: Locale): Promise<Product | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("BoutiqueSetting")
    .select(BOUTIQUE_SETTING_COLUMNS)
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    logFailure("getFeaturedProduct", error.message);
    return null;
  }

  const slug = toBoutiqueSetting(data)?.featuredProductSlug;
  return slug ? getProductBySlug(locale, slug) : null;
}

/**
 * Every slug with a detail page, for `/perfume/[slug]`'s `generateStaticParams`.
 *
 * Fragrances only: body care, home fragrance, and discovery sets are sold from
 * their category grid and have no PDP, so prerendering `/perfume/<their slug>`
 * would publish a URL nothing links to and `productHref()` never emits.
 */
export async function getProductSlugs(): Promise<string[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Product")
    .select("slug, collection:Collection!inner(kind)")
    .eq("collection.kind", "FRAGRANCE")
    .eq("isArchived", false)
    .is("deletedAt", null)
    .order("sortOrder");

  if (error) {
    logFailure("getProductSlugs", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) => (typeof row.slug === "string" ? row.slug : null))
    .filter((slug): slug is string => slug !== null);
}

/**
 * Every body-care and home-fragrance slug, for `/ritual/[slug]`'s
 * `generateStaticParams` and for the sitemap.
 *
 * The list twin of {@link getRitualProductBySlug}, scoped by the same `in`
 * filter — so the routes that get prerendered are exactly the routes that
 * resolve, and nothing in the sitemap can 404.
 */
export async function getRitualProductSlugs(): Promise<string[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Product")
    .select("slug, collection:Collection!inner(kind)")
    .in("collection.kind", RITUAL_KINDS)
    .eq("isArchived", false)
    .is("deletedAt", null)
    .order("sortOrder");

  if (error) {
    logFailure("getRitualProductSlugs", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) => (typeof row.slug === "string" ? row.slug : null))
    .filter((slug): slug is string => slug !== null);
}

/**
 * "You may also love" cards for a product detail page.
 *
 * Ranked by **scent**, not by shelf: `related_products()` orders candidates by
 * cosine distance between their `search_document` embeddings, so a resinous
 * Signature fragrance can surface beside a resinous Noir one instead of
 * whichever three happen to share a collection.
 *
 * Two things it deliberately keeps from the previous implementation. It prefers
 * the product's own collection whenever vectors cannot decide — which is the
 * whole ordering until `npm run embed` has run, so the rail is never empty on a
 * fresh database. And it tops the list up from the rest of the catalog: Noir
 * holds two fragrances and Gemstone six, so without the top-up a visitor would
 * see one suggestion on one page and four on another. The rail asks for four —
 * the width `<RelatedProducts>` grids to at `lg:` — and the top-up is what
 * makes four reachable from a two-product collection.
 *
 * `kinds` is what the rail is allowed to draw from, and it defaults to the
 * fragrances so `/perfume/[slug]` reads exactly as it did before the argument
 * existed. Only `/ritual/[slug]` widens it — see {@link RITUAL_RELATED_KINDS}.
 * It is a server-side constant at every call site and never request-derived:
 * this is the one parameter that decides what a visitor is shown, so it must
 * not be something they can set.
 */
export async function getRelatedProductCards(
  locale: Locale,
  slug: string,
  limit = 4,
  kinds: readonly CollectionKind[] = ["FRAGRANCE"],
): Promise<ProductCardData[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return [];

  const { data, error } = await supabase
    .rpc("related_products", {
      product_slug: slug,
      match_limit: limit,
      kinds,
    })
    // The function returns `setof "Product"`, so the projection is applied on
    // top of it — without this the response would carry every column,
    // embedding included.
    .select(PRODUCT_CARD_COLUMNS);

  // `data` is typed loosely for an RPC projection; the row schema is what
  // actually decides whether each row is a card.
  return toCards(locale, "getRelatedProductCards", {
    data: data as unknown[] | null,
    error,
  });
}
