import "server-only";

import { z } from "zod";

import { productReadiness, type ReadinessCheck } from "@/src/lib/admin/product-readiness";
import { getSupabaseAdmin } from "@/src/lib/supabase";

/**
 * The Products list, as the Desk reads it (Stage 8.1,
 * prompts/admin-catalogue-redesign.md): a primary photo, the type, the
 * collection's name, price, cost and margin, stock, and the four "ready to
 * sell" checks. Read only, service role only — `costInCents` is the house's
 * margin and never leaves the admin.
 */

const COLUMNS =
  "slug, name, sku, productType, concentration, volumeMl, priceInCents, costInCents, inventoryOnline, " +
  "isArchived, collectionSlug, sortOrder, " +
  "subtitle, subtitle_ar, description, description_ar, story, story_ar, format, format_ar, badge, badge_ar, " +
  "includes, includes_ar, topNotes, topNotes_ar, heartNotes, heartNotes_ar, baseNotes, baseNotes_ar, " +
  "collection:Collection(name), images:ProductImage(url, isPrimary, sortOrder)";

const text = z.string().nullable().default(null);
const list = z.array(z.string()).nullable().default(null);

const rowSchema = z.object({
  slug: z.string(),
  name: z.string(),
  sku: z.string(),
  productType: z.string().nullable().default(null),
  concentration: z.string().nullable().default(null),
  volumeMl: z.number().nullable().default(null),
  priceInCents: z.number(),
  costInCents: z.number().nullable().default(null),
  inventoryOnline: z.number(),
  isArchived: z.boolean(),
  collectionSlug: z.string(),
  sortOrder: z.number(),
  subtitle: text,
  subtitle_ar: text,
  description: text,
  description_ar: text,
  story: text,
  story_ar: text,
  format: text,
  format_ar: text,
  badge: text,
  badge_ar: text,
  includes: list,
  includes_ar: list,
  topNotes: list,
  topNotes_ar: list,
  heartNotes: list,
  heartNotes_ar: list,
  baseNotes: list,
  baseNotes_ar: list,
  collection: z.object({ name: z.string() }).nullable().default(null),
  images: z.array(z.object({ url: z.string(), isPrimary: z.boolean(), sortOrder: z.number() })).default([]),
});

export type ProductKind = "perfume" | "mist" | "set";

export interface ProductOverview {
  slug: string;
  name: string;
  sku: string;
  kind: ProductKind;
  /** "Perfume · Eau de Parfum · 50 ml" */
  typeLine: string;
  collectionName: string;
  priceInCents: number;
  costInCents: number | null;
  /** Percent of the price that is margin, or null without a cost. */
  marginPercent: number | null;
  inventoryOnline: number;
  isArchived: boolean;
  photo: string | null;
  checks: ReadinessCheck[];
}

const TYPE_LABEL: Record<string, string> = {
  PERFUME: "Perfume",
  BODY_MIST: "Body mist",
  HAIR_MIST: "Hair mist",
  BOX: "Discovery set",
  GIFT: "Gift set",
};

const CONCENTRATION_LABEL: Record<string, string> = {
  PARFUM: "Parfum",
  EXTRAIT_DE_PARFUM: "Extrait de Parfum",
  EAU_DE_PARFUM: "Eau de Parfum",
  ATTAR_OIL: "Attar oil",
};

function kindOf(type: string | null): ProductKind {
  if (type === "BODY_MIST" || type === "HAIR_MIST") return "mist";
  if (type === "BOX" || type === "GIFT") return "set";
  return "perfume";
}

/** A small Cloudinary rendition for the list; other hosts pass through. */
export function thumbnail(url: string | null): string | null {
  if (!url) return null;
  return url.includes("res.cloudinary.com/") && url.includes("/image/upload/")
    ? url.replace("/image/upload/", "/image/upload/c_fill,w_96,h_120,q_auto,f_auto/")
    : url;
}

export async function listProductOverview(): Promise<ProductOverview[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("Product")
    .select(COLUMNS)
    .is("deletedAt", null)
    .order("collectionSlug")
    .order("sortOrder");

  if (error) {
    console.error(`[admin/products] listProductOverview failed: ${error.message}`);
    return [];
  }

  return (data ?? []).flatMap((raw) => {
    const parsed = rowSchema.safeParse(raw);
    if (!parsed.success) return [];
    const row = parsed.data;

    const images = [...row.images].sort((a, b) => a.sortOrder - b.sortOrder);
    const primary = images.find((image) => image.isPrimary) ?? images[0] ?? null;

    const typeLine = [
      row.productType ? TYPE_LABEL[row.productType] ?? row.productType : "Product",
      row.concentration ? CONCENTRATION_LABEL[row.concentration] ?? null : null,
      row.volumeMl ? `${row.volumeMl} ml` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    const cost = row.costInCents && row.costInCents > 0 ? row.costInCents : null;

    return [
      {
        slug: row.slug,
        name: row.name,
        sku: row.sku,
        kind: kindOf(row.productType),
        typeLine,
        collectionName: row.collection?.name ?? row.collectionSlug,
        priceInCents: row.priceInCents,
        costInCents: cost,
        marginPercent: cost && row.priceInCents > 0 ? Math.round(((row.priceInCents - cost) / row.priceInCents) * 100) : null,
        inventoryOnline: row.inventoryOnline,
        isArchived: row.isArchived,
        photo: thumbnail(primary?.url ?? null),
        checks: productReadiness({
          costInCents: row.costInCents,
          inventoryOnline: row.inventoryOnline,
          imageCount: images.length,
          textPairs: [
            { label: "subtitle", en: row.subtitle, ar: row.subtitle_ar },
            { label: "description", en: row.description, ar: row.description_ar },
            { label: "story", en: row.story, ar: row.story_ar },
            { label: "format line", en: row.format, ar: row.format_ar },
            { label: "badge", en: row.badge, ar: row.badge_ar },
          ],
          listPairs: [
            { label: "top notes", en: row.topNotes ?? [], ar: row.topNotes_ar },
            { label: "heart notes", en: row.heartNotes ?? [], ar: row.heartNotes_ar },
            { label: "base notes", en: row.baseNotes ?? [], ar: row.baseNotes_ar },
            { label: "set contents", en: row.includes ?? [], ar: row.includes_ar },
          ],
        }),
      },
    ];
  });
}
