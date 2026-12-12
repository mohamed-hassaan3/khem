import "server-only";

/**
 * The reads behind `/feeds/google-merchant.xml` (prompts/google-merchant-feed.md).
 *
 * ## What is listed
 *
 * Every product a shopper can buy from its own page (D2): a collection kind
 * with a detail page (`hasDetailPage()` — the sitemap's scope), not archived,
 * not soft-deleted, not `excludeFromShopping`, priced above zero, with at least
 * one stored photograph. Out-of-stock products stay in and say so.
 *
 * ## Failure throws — unlike the storefront reads
 *
 * The rest of `src/services/` degrades to `[]` so a page renders its empty
 * state. Here that would be the worst outcome: a 200 with no items makes
 * Merchant Center delete every product, and a promotions read that quietly
 * returned nothing would publish list prices while the pages show sale prices.
 * So every read here throws, and the route answers 503 — Merchant Center keeps
 * the last good fetch and tries again.
 *
 * ## Publishable key
 *
 * Row-level security already hides archived and deleted rows and campaigns
 * that are not live; the explicit filters below are belt and braces. Nothing
 * here needs, or gets, the service role.
 */

import { z } from "zod";

import { prelaunchEnabled } from "@/src/lib/prelaunch";
import { toMerchantProduct, type MerchantProduct } from "@/src/lib/merchant/product";
import { PRODUCT_TYPE_VALUES } from "@/src/lib/product-types";
import { hasDetailPage } from "@/src/lib/routes";
import { getSupabasePublic } from "@/src/lib/supabase";
import { parseList, toProductPromotion, PRODUCT_PROMOTION_COLUMNS } from "@/src/schemas/db/marketing";
import { getDeliveryTerms } from "@/src/services/delivery";
import type { ProductPromotion } from "@/src/types/marketing";

export class MerchantFeedUnavailable extends Error {}

/** English columns only — the feed is English. Never `costInCents`. */
const FEED_COLUMNS =
  "id, name, slug, description, sku, priceInCents, inventory:inventoryOnline, " +
  "volumeMl, concentration, format, productType, includes, " +
  "topNotes, heartNotes, baseNotes, " +
  "collection:Collection!inner(name, kind, category:Category(name)), " +
  "images:ProductImage(url, isPrimary, sortOrder)";

/** PostgREST returns a to-one embed as an object, or occasionally an array of one. */
function one<T extends z.ZodTypeAny>(schema: T) {
  return z.union([schema, z.array(schema).length(1).transform((rows) => rows[0])]);
}

const feedRowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string(),
  sku: z.string().min(1),
  priceInCents: z.number().int(),
  inventory: z.number().int(),
  volumeMl: z.number().int().nullable(),
  concentration: z
    .enum(["PARFUM", "EXTRAIT_DE_PARFUM", "EAU_DE_PARFUM", "ATTAR_OIL"])
    .nullable(),
  format: z.string().nullable(),
  productType: z.enum(PRODUCT_TYPE_VALUES).nullable(),
  includes: z.array(z.string()),
  topNotes: z.array(z.string()),
  heartNotes: z.array(z.string()),
  baseNotes: z.array(z.string()),
  collection: one(
    z.object({
      name: z.string(),
      kind: z.enum(["FRAGRANCE", "BODY", "DISCOVERY", "GIFT"]),
      category: one(z.object({ name: z.string() })).nullable().optional(),
    }),
  ),
  images: z
    .array(z.object({ url: z.string().url(), isPrimary: z.boolean(), sortOrder: z.number() }))
    .default([]),
});

const promotionStartSchema = z.object({
  id: z.string(),
  startsAt: z.string().nullable(),
});

/** Primary first, then gallery order — the primary is what a card shows. */
function orderedImageUrls(images: z.infer<typeof feedRowSchema>["images"]): string[] {
  return [...images]
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
    .map((image) => image.url)
    .filter((url) => url.startsWith("https://"));
}

/**
 * Every listable product, ready to serialise. Throws
 * {@link MerchantFeedUnavailable} when any read fails.
 */
export async function getMerchantProducts(): Promise<MerchantProduct[]> {
  // The storefront is closed behind the cover: product pages redirect, so
  // nothing is listable. An empty feed is the truthful answer while it lasts.
  if (prelaunchEnabled()) return [];

  const supabase = getSupabasePublic();
  if (!supabase) throw new MerchantFeedUnavailable("Supabase is not configured");

  const [productsResult, promotionsResult, terms] = await Promise.all([
    supabase
      .from("Product")
      .select(FEED_COLUMNS)
      .eq("isArchived", false)
      .is("deletedAt", null)
      .eq("excludeFromShopping", false)
      .order("sortOrder"),
    supabase.from("active_product_promotions").select(PRODUCT_PROMOTION_COLUMNS),
    getDeliveryTerms("ONLINE"),
  ]);

  if (productsResult.error) {
    throw new MerchantFeedUnavailable(`products: ${productsResult.error.message}`);
  }
  if (promotionsResult.error) {
    throw new MerchantFeedUnavailable(`promotions: ${promotionsResult.error.message}`);
  }

  const promotions = new Map<string, ProductPromotion>(
    parseList(promotionsResult.data, (row) => toProductPromotion(row, "en")).map((entry) => [
      entry.slug,
      entry.promotion,
    ]),
  );

  // When each running promotion began — `sale_price_effective_date` needs both
  // ends. The policy on `promotions` exposes only live rows, which are exactly
  // the ones referenced here; a future campaign is never pre-announced.
  const promotionIds = [...new Set([...promotions.values()].map((p) => p.promotionId))];
  const startsById = new Map<string, string | null>();
  if (promotionIds.length > 0) {
    const { data, error } = await supabase
      .from("promotions")
      .select("id, startsAt")
      .in("id", promotionIds);
    if (error) throw new MerchantFeedUnavailable(`promotion windows: ${error.message}`);
    for (const row of parseList(data, (raw) => promotionStartSchema.safeParse(raw).data ?? null)) {
      startsById.set(row.id, row.startsAt ? new Date(row.startsAt).toISOString() : null);
    }
  }

  const rows = parseList(productsResult.data, (raw) => {
    const parsed = feedRowSchema.safeParse(raw);
    if (!parsed.success) {
      console.error("[merchant-feed] dropped a malformed product row");
      return null;
    }
    return parsed.data;
  });

  const products: MerchantProduct[] = [];
  for (const row of rows) {
    if (!hasDetailPage({ slug: row.slug, collectionKind: row.collection.kind })) continue;

    const promotion = promotions.get(row.slug) ?? null;
    const merchant = toMerchantProduct(
      {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        sku: row.sku,
        priceInCents: row.priceInCents,
        inventory: row.inventory,
        volumeMl: row.volumeMl,
        concentration: row.concentration,
        format: row.format,
        productType: row.productType,
        includes: row.includes,
        topNotes: row.topNotes,
        heartNotes: row.heartNotes,
        baseNotes: row.baseNotes,
        collectionKind: row.collection.kind,
        collectionName: row.collection.name,
        categoryName: row.collection.category?.name ?? null,
        imageUrls: orderedImageUrls(row.images),
        promotion,
        promotionStartsAt: promotion ? (startsById.get(promotion.promotionId) ?? null) : null,
      },
      terms,
    );
    if (merchant) products.push(merchant);
  }

  return products;
}
