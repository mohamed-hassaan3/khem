/**
 * The perfume page's story — read separately from `getProductBySlug()` on
 * purpose (prompts/pdp-materials-story.md).
 *
 * The film, the bottle cut-out and the three materials matter to one page, so
 * they are not added to `PRODUCT_COLUMNS`, which every grid, search result and
 * cart line shares. Each read degrades to "nothing", and the page hides the
 * part it would have filled: a stalled read costs a section, never the page.
 */
import "server-only";

import { cache } from "react";

import type { Locale } from "@/src/lib/i18n/config";
import { resolveOptionalText, resolveText } from "@/src/lib/i18n/resolve";
import { getSupabasePublic } from "@/src/lib/supabase";
import { PRODUCT_CARD_COLUMNS, toProductCard } from "@/src/schemas/db/catalog";
import {
  MATERIAL_TIERS,
  PRODUCT_MATERIAL_COLUMNS,
  oilsStepRowSchema,
  oilsStoryRowSchema,
  productMaterialRowSchema,
  productMediaRowSchema,
  type MaterialTier,
} from "@/src/schemas/story";
import { getProductPromotions } from "@/src/services/marketing";
import type { ProductCardData } from "@/src/types/catalog";

function logFailure(query: string, message: string): void {
  console.error(`[product-story] ${query} failed: ${message}`);
}

export interface ProductMaterial {
  tier: MaterialTier;
  /** The product's own line about this material. */
  line: string | null;
  ingredient: {
    id: string;
    name: string;
    latinName: string | null;
    origin: string | null;
    imageUrl: string | null;
    imageAlt: string;
  };
}

export interface ProductStory {
  filmUrl: string | null;
  bottleCutout: { url: string; alt: string } | null;
  /** Ordered top → heart → base; stages without a material are absent. */
  materials: ProductMaterial[];
}

const EMPTY_STORY: ProductStory = { filmUrl: null, bottleCutout: null, materials: [] };

export const getProductStory = cache(async function getProductStory(
  slug: string,
  locale: Locale,
  productName: string,
): Promise<ProductStory> {
  const supabase = getSupabasePublic();
  if (!supabase) return EMPTY_STORY;

  const [media, materials] = await Promise.all([
    supabase
      .from("Product")
      .select("filmUrl, bottleCutoutUrl, bottleCutoutAlt, bottleCutoutAlt_ar")
      .eq("slug", slug)
      .maybeSingle(),
    supabase.from("ProductMaterial").select(PRODUCT_MATERIAL_COLUMNS).eq("productSlug", slug),
  ]);

  if (media.error) logFailure("getProductStory media", media.error.message);
  if (materials.error) logFailure("getProductStory materials", materials.error.message);

  const mediaRow = productMediaRowSchema.safeParse(media.data ?? {});
  const m = mediaRow.success ? mediaRow.data : null;

  const rows = (materials.data ?? [])
    .map((row) => productMaterialRowSchema.safeParse(row))
    .flatMap((parsed) => (parsed.success ? [parsed.data] : []));

  const parsedMaterials: ProductMaterial[] = rows
    .flatMap((row) => {
      const joined = Array.isArray(row.ingredient) ? row.ingredient[0] : row.ingredient;
      if (!joined) return [];
      const name = resolveText(joined.name, joined.name_ar, locale);
      return [
        {
          tier: row.tier,
          line: resolveOptionalText(row.line, row.line_ar, locale),
          ingredient: {
            id: joined.id,
            name,
            latinName: joined.latinName,
            origin: resolveOptionalText(joined.origin, joined.origin_ar, locale),
            imageUrl: joined.imageUrl,
            imageAlt: resolveOptionalText(joined.imageAlt, joined.imageAlt_ar, locale) ?? name,
          },
        },
      ];
    })
    .sort((a, b) => MATERIAL_TIERS.indexOf(a.tier) - MATERIAL_TIERS.indexOf(b.tier));

  return {
    filmUrl: m?.filmUrl ?? null,
    bottleCutout: m?.bottleCutoutUrl
      ? {
          url: m.bottleCutoutUrl,
          alt: resolveOptionalText(m.bottleCutoutAlt, m.bottleCutoutAlt_ar, locale) ?? productName,
        }
      : null,
    materials: parsedMaterials,
  };
});

/**
 * Wear · Layer · Carry — the perfume, Body Mist and Hair Mist sharing a name.
 *
 * Derived, never authored (decision 6): matching is on the name,
 * case-insensitively, among live products. An empty result hides the section.
 * The perfume page fills "wear" with itself and ignores `perfume`; a mist page
 * (`/ritual/[slug]`) takes it from here, and finds itself among the mists.
 */
export const getRitualCompanions = cache(async function getRitualCompanions(
  productName: string,
  locale: Locale,
): Promise<{
  perfume: ProductCardData | null;
  bodyMist: ProductCardData | null;
  hairMist: ProductCardData | null;
}> {
  const none = { perfume: null, bodyMist: null, hairMist: null };
  const supabase = getSupabasePublic();
  if (!supabase || productName.trim().length === 0) return none;

  const [{ data, error }, promotions] = await Promise.all([
    supabase
      .from("Product")
      .select(PRODUCT_CARD_COLUMNS)
      .in("productType", ["PERFUME", "BODY_MIST", "HAIR_MIST"])
      // Exact, case-insensitive: `%`, `_` and `\` in a name are literals.
      .ilike("name", productName.trim().replace(/[%_\\]/g, "\\$&"))
      .eq("isArchived", false)
      .is("deletedAt", null),
    getProductPromotions(locale),
  ]);

  if (error) {
    logFailure("getRitualCompanions", error.message);
    return none;
  }

  const cards = (data ?? []).flatMap((row) => {
    const card = toProductCard(row, locale, promotions);
    return card ? [card] : [];
  });

  return {
    perfume: cards.find((card) => card.productType === "PERFUME") ?? null,
    bodyMist: cards.find((card) => card.productType === "BODY_MIST") ?? null,
    hairMist: cards.find((card) => card.productType === "HAIR_MIST") ?? null,
  };
});

export interface OilsStory {
  eyebrow: string;
  title: string;
  body: string;
  pillars: { title: string; text: string }[];
  steps: { id: string; title: string; body: string; imageUrl: string | null; imageAlt: string }[];
}

export const getOilsStory = cache(async function getOilsStory(
  locale: Locale,
): Promise<OilsStory | null> {
  const supabase = getSupabasePublic();
  if (!supabase) return null;

  const [story, steps] = await Promise.all([
    supabase
      .from("OilsStory")
      .select("eyebrow, eyebrow_ar, title, title_ar, body, body_ar, pillars")
      .eq("id", "house")
      .maybeSingle(),
    supabase
      .from("OilsStep")
      .select("id, sortOrder, title, title_ar, body, body_ar, imageUrl, imageAlt, imageAlt_ar")
      .order("sortOrder"),
  ]);

  if (story.error) logFailure("getOilsStory", story.error.message);
  if (steps.error) logFailure("getOilsStory steps", steps.error.message);

  const parsed = oilsStoryRowSchema.safeParse(story.data);
  if (!parsed.success) return null;
  const s = parsed.data;

  return {
    eyebrow: resolveText(s.eyebrow, s.eyebrow_ar, locale),
    title: resolveText(s.title, s.title_ar, locale),
    body: resolveText(s.body, s.body_ar, locale),
    pillars: s.pillars.map((p) => ({
      title: resolveText(p.title, p.title_ar ?? null, locale),
      text: resolveText(p.text, p.text_ar ?? null, locale),
    })),
    steps: (steps.data ?? [])
      .map((row) => oilsStepRowSchema.safeParse(row))
      .flatMap((r) => (r.success ? [r.data] : []))
      .map((step) => {
        const title = resolveText(step.title, step.title_ar, locale);
        return {
          id: step.id,
          title,
          body: resolveText(step.body, step.body_ar, locale),
          imageUrl: step.imageUrl,
          imageAlt: resolveOptionalText(step.imageAlt, step.imageAlt_ar, locale) ?? title,
        };
      }),
  };
});
