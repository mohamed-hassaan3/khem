import "server-only";

import { cache } from "react";
import { z } from "zod";

import type { Locale } from "@/src/lib/i18n/config";
import { resolveOptionalText } from "@/src/lib/i18n/resolve";
import { getSupabasePublic } from "@/src/lib/supabase";

/**
 * The transparent bottle of many products in one query — the collection flows
 * (`prompts/collections-bottle-flow.md`) draw up to fourteen at once, and
 * `getProductStory()` would be one round trip each.
 *
 * Returns a map keyed by product slug. A product without a cut-out is simply
 * absent; any failure returns an empty map, and every caller then falls back to
 * the primary photograph in an arch, as New Arrival does.
 */
export interface BottleCutout {
  url: string;
  /** Localised alt, or null when the row has none (callers use the name). */
  alt: string | null;
}

const rowSchema = z.object({
  slug: z.string(),
  bottleCutoutUrl: z.string().nullable(),
  bottleCutoutAlt: z.string().nullable(),
  bottleCutoutAlt_ar: z.string().nullable(),
});

export const getBottleCutouts = cache(async function getBottleCutouts(
  slugs: readonly string[],
  locale: Locale,
): Promise<Map<string, BottleCutout>> {
  const out = new Map<string, BottleCutout>();
  if (slugs.length === 0) return out;

  const supabase = getSupabasePublic();
  if (!supabase) return out;

  const { data, error } = await supabase
    .from("Product")
    .select("slug, bottleCutoutUrl, bottleCutoutAlt, bottleCutoutAlt_ar")
    .in("slug", [...slugs]);

  if (error) {
    console.error(`[bottle-cutouts] getBottleCutouts failed: ${error.message}`);
    return out;
  }

  for (const raw of data ?? []) {
    const parsed = rowSchema.safeParse(raw);
    if (!parsed.success || !parsed.data.bottleCutoutUrl) continue;
    const row = parsed.data;
    out.set(row.slug, {
      url: row.bottleCutoutUrl as string,
      alt: resolveOptionalText(row.bottleCutoutAlt, row.bottleCutoutAlt_ar, locale),
    });
  }
  return out;
});
