/**
 * Dashboard reads for the perfume story editor and the natural-oils page
 * (prompts/pdp-materials-story.md). Secret-key client: every caller sits
 * behind `requireAdmin()` in its page.
 */
import "server-only";

import { getSupabaseAdmin } from "@/src/lib/supabase";
import { MATERIAL_TIERS, type MaterialTier } from "@/src/schemas/story";

export interface AdminProductStory {
  filmUrl: string;
  bottleCutoutUrl: string;
  bottleCutoutAlt: string;
  bottleCutoutAlt_ar: string;
  materials: { tier: MaterialTier; ingredientId: string; line: string; line_ar: string }[];
}

export interface AdminOilsStory {
  eyebrow: string;
  eyebrow_ar: string;
  title: string;
  title_ar: string;
  body: string;
  body_ar: string;
  pillars: { title: string; title_ar: string; text: string; text_ar: string }[];
  steps: {
    id: string;
    title: string;
    title_ar: string;
    body: string;
    body_ar: string;
    imageUrl: string;
    imageAlt: string;
    imageAlt_ar: string;
  }[];
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

export async function getAdminProductStory(slug: string): Promise<AdminProductStory> {
  const supabase = getSupabaseAdmin();
  const blank: AdminProductStory = {
    filmUrl: "",
    bottleCutoutUrl: "",
    bottleCutoutAlt: "",
    bottleCutoutAlt_ar: "",
    materials: MATERIAL_TIERS.map((tier) => ({ tier, ingredientId: "", line: "", line_ar: "" })),
  };
  if (!supabase) return blank;

  const [media, materials] = await Promise.all([
    supabase
      .from("Product")
      .select("filmUrl, bottleCutoutUrl, bottleCutoutAlt, bottleCutoutAlt_ar")
      .eq("slug", slug)
      .maybeSingle(),
    supabase.from("ProductMaterial").select("tier, ingredientId, line, line_ar").eq("productSlug", slug),
  ]);

  const rows = materials.data ?? [];
  return {
    filmUrl: text(media.data?.filmUrl),
    bottleCutoutUrl: text(media.data?.bottleCutoutUrl),
    bottleCutoutAlt: text(media.data?.bottleCutoutAlt),
    bottleCutoutAlt_ar: text(media.data?.bottleCutoutAlt_ar),
    materials: MATERIAL_TIERS.map((tier) => {
      const row = rows.find((entry) => entry.tier === tier);
      return {
        tier,
        ingredientId: text(row?.ingredientId),
        line: text(row?.line),
        line_ar: text(row?.line_ar),
      };
    }),
  };
}

export async function listIngredientOptions(): Promise<{ value: string; label: string }[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];
  const { data } = await supabase.from("Ingredient").select("id, name, latinName").order("sortOrder");
  return (data ?? []).map((row) => ({
    value: text(row.id),
    label: row.latinName ? `${text(row.name)} — ${text(row.latinName)}` : text(row.name),
  }));
}

export async function getAdminOilsStory(): Promise<AdminOilsStory | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const [story, steps] = await Promise.all([
    supabase.from("OilsStory").select("*").eq("id", "house").maybeSingle(),
    supabase.from("OilsStep").select("*").order("sortOrder"),
  ]);
  if (!story.data) return null;

  const pillars = Array.isArray(story.data.pillars) ? story.data.pillars : [];
  return {
    eyebrow: text(story.data.eyebrow),
    eyebrow_ar: text(story.data.eyebrow_ar),
    title: text(story.data.title),
    title_ar: text(story.data.title_ar),
    body: text(story.data.body),
    body_ar: text(story.data.body_ar),
    pillars: [0, 1, 2].map((i) => {
      const p = (pillars[i] ?? {}) as Record<string, unknown>;
      return { title: text(p.title), title_ar: text(p.title_ar), text: text(p.text), text_ar: text(p.text_ar) };
    }),
    steps: (steps.data ?? []).map((row) => ({
      id: text(row.id),
      title: text(row.title),
      title_ar: text(row.title_ar),
      body: text(row.body),
      body_ar: text(row.body_ar),
      imageUrl: text(row.imageUrl),
      imageAlt: text(row.imageAlt),
      imageAlt_ar: text(row.imageAlt_ar),
    })),
  };
}
