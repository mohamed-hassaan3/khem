"use server";

/**
 * The perfume page's story — film, bottle cut-out, three materials — and the
 * natural-oils block (prompts/pdp-materials-story.md, Stage A).
 *
 * Saved apart from `updateProduct()` on purpose, the way the gallery is
 * (`saveProductImages`): a story edit never re-validates prices, SKUs or stock.
 */
import { requireAdmin } from "@/src/lib/admin/auth";
import { revalidateOilsStory, revalidateProduct } from "@/src/lib/admin/revalidate";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { AdminActionResult } from "@/src/schemas/admin";
import { saveOilsStorySchema, saveProductStorySchema } from "@/src/schemas/story";
import type { CollectionKind, ProductTag } from "@/src/types/catalog";

import { UNCONFIGURED, fieldErrorsFrom } from "./shared";

function failure(context: string, email: string, message: string): AdminActionResult {
  console.error(`[admin] ${context} failed (${email}): ${message}`);
  return { ok: false, message: "Nothing was saved — the database refused the change. Try again." };
}

export async function saveProductStory(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = saveProductStorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { slug, filmUrl, bottleCutoutUrl, bottleCutoutAlt, bottleCutoutAlt_ar, materials } = parsed.data;

  const { data: product, error: readError } = await supabase
    .from("Product")
    .select("slug, collectionSlug, tags, collection:Collection!inner(kind, categorySlug)")
    .eq("slug", slug)
    .maybeSingle();

  if (readError) return failure("saveProductStory read", actor.email, readError.message);
  if (!product) return { ok: false, message: "That product no longer exists." };

  const { error: mediaError } = await supabase
    .from("Product")
    .update({ filmUrl, bottleCutoutUrl, bottleCutoutAlt, bottleCutoutAlt_ar, updatedAt: new Date().toISOString() })
    .eq("slug", slug);
  if (mediaError) return failure("saveProductStory media", actor.email, mediaError.message);

  const keep = materials.filter((row) => row.ingredientId !== null);
  const clear = materials.filter((row) => row.ingredientId === null).map((row) => row.tier);

  if (clear.length > 0) {
    const { error } = await supabase.from("ProductMaterial").delete().eq("productSlug", slug).in("tier", clear);
    if (error) return failure("saveProductStory clear", actor.email, error.message);
  }

  if (keep.length > 0) {
    const { error } = await supabase.from("ProductMaterial").upsert(
      keep.map((row) => ({
        productSlug: slug,
        tier: row.tier,
        ingredientId: row.ingredientId,
        line: row.line,
        line_ar: row.line_ar,
        updatedAt: new Date().toISOString(),
      })),
      { onConflict: "productSlug,tier" },
    );
    if (error) {
      if (error.code === "23503") {
        return { ok: false, message: "Some fields need attention.", fieldErrors: { materials: "One of the chosen ingredients no longer exists." } };
      }
      return failure("saveProductStory materials", actor.email, error.message);
    }
  }

  const parent = Array.isArray(product.collection) ? product.collection[0] : product.collection;
  const tags: ProductTag[] = (Array.isArray(product.tags) ? product.tags : []).filter(
    (tag): tag is ProductTag => tag === "NEW_ARRIVAL",
  );
  revalidateProduct({
    slug,
    collectionSlug: product.collectionSlug as string,
    categorySlug: (parent?.categorySlug as string | undefined) ?? "",
    collectionKind: (parent?.kind as CollectionKind | undefined) ?? "FRAGRANCE",
    tags,
  });

  return { ok: true, slug, message: "Story and media saved." };
}

export async function saveOilsStory(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = saveOilsStorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { steps, ...story } = parsed.data;
  const now = new Date().toISOString();

  const { error: storyError } = await supabase
    .from("OilsStory")
    .upsert({ id: "house", ...story, updatedAt: now }, { onConflict: "id" });
  if (storyError) return failure("saveOilsStory", actor.email, storyError.message);

  const { error: stepsError } = await supabase.from("OilsStep").upsert(
    steps.map((step, index) => ({ ...step, sortOrder: index, updatedAt: now })),
    { onConflict: "id" },
  );
  if (stepsError) return failure("saveOilsStory steps", actor.email, stepsError.message);

  const ids = steps.map((step) => step.id);
  const { error: pruneError } = await supabase
    .from("OilsStep")
    .delete()
    // Step ids are `[a-z0-9-]` (schema), so they are safe inside the list.
    .not("id", "in", `(${ids.join(",")})`);
  if (pruneError) return failure("saveOilsStory prune", actor.email, pruneError.message);

  revalidateOilsStory();
  return { ok: true, slug: "oils", message: "Natural oils saved." };
}
