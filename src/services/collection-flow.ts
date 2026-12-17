import "server-only";

import { cache } from "react";
import { z } from "zod";

import {
  parseBottleFlowStyle,
  parseHouseFlowStyle,
  type BottleFlowStyle,
  type HouseFlowStyle,
} from "@/src/lib/collections/flow-style";
import { getSupabasePublic } from "@/src/lib/supabase";

/**
 * The admin's flow overrides for a page's houses and bottles
 * (`prompts/collections-flow-admin.md`), one query per table, in parallel.
 *
 * Any failure — including migration 0119 not applied yet — returns empty maps,
 * and every caller then draws the design. A stored value that does not parse
 * is logged and treated as the design too (`parseHouseFlowStyle()`).
 */
export interface FlowOverrides {
  houses: Map<string, HouseFlowStyle>;
  bottles: Map<string, BottleFlowStyle>;
}

const rowSchema = z.object({ slug: z.string(), flowStyle: z.unknown() });

async function load(
  table: "Collection" | "Product",
  slugs: readonly string[],
): Promise<z.infer<typeof rowSchema>[]> {
  if (slugs.length === 0) return [];
  const supabase = getSupabasePublic();
  if (!supabase) return [];
  const { data, error } = await supabase.from(table).select("slug, flowStyle").in("slug", [...slugs]);
  if (error) {
    console.error(`[collection-flow] ${table}.flowStyle read failed: ${error.message}`);
    return [];
  }
  return (data ?? []).flatMap((raw) => {
    const parsed = rowSchema.safeParse(raw);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Keyed by a joined string so React's `cache()` sees equal calls as one. */
const loadAll = cache(async function loadAll(houseKey: string, bottleKey: string): Promise<FlowOverrides> {
  const [houseRows, bottleRows] = await Promise.all([
    load("Collection", houseKey ? houseKey.split("\n") : []),
    load("Product", bottleKey ? bottleKey.split("\n") : []),
  ]);
  return {
    houses: new Map(houseRows.map((row) => [row.slug, parseHouseFlowStyle(row.flowStyle, row.slug)])),
    bottles: new Map(bottleRows.map((row) => [row.slug, parseBottleFlowStyle(row.flowStyle, row.slug)])),
  };
});

export function getFlowOverrides(
  houseSlugs: readonly string[],
  productSlugs: readonly string[],
): Promise<FlowOverrides> {
  return loadAll([...houseSlugs].sort().join("\n"), [...productSlugs].sort().join("\n"));
}
