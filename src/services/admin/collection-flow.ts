import "server-only";

import { z } from "zod";

import {
  parseBottleFlowStyle,
  parseHouseFlowStyle,
  type BottleFlowStyle,
  type HouseFlowStyle,
} from "@/src/lib/collections/flow-style";
import { flowOrderOf, orderByPosition } from "@/src/components/collections/flow/palettes";
import { getSupabaseAdmin } from "@/src/lib/supabase";

/**
 * What the admin's "Collection flow" panel edits (`prompts/collections-flow-admin.md`):
 * the house's stored overrides and every live perfume in it with its own.
 *
 * `available: false` means the column is not there yet (migration 0119 not
 * applied) — the panel then says so instead of offering a save that would fail.
 */
export interface AdminFlowBottle {
  slug: string;
  name: string;
  cutoutUrl: string | null;
  style: BottleFlowStyle;
}

export interface AdminCollectionFlow {
  available: boolean;
  style: HouseFlowStyle;
  bottles: AdminFlowBottle[];
}

const houseRow = z.object({ flowStyle: z.unknown() });
const productRow = z.object({
  slug: z.string(),
  name: z.string(),
  bottleCutoutUrl: z.string().nullable(),
  flowStyle: z.unknown(),
});

export async function getAdminCollectionFlow(slug: string): Promise<AdminCollectionFlow> {
  const empty: AdminCollectionFlow = { available: false, style: {}, bottles: [] };
  const supabase = getSupabaseAdmin();
  if (!supabase) return empty;

  const [house, products] = await Promise.all([
    supabase.from("Collection").select("flowStyle").eq("slug", slug).maybeSingle(),
    supabase
      .from("Product")
      .select("slug, name, bottleCutoutUrl, flowStyle")
      .eq("collectionSlug", slug)
      .eq("isArchived", false)
      .is("deletedAt", null)
      .order("sortOrder", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (house.error || products.error) {
    console.error(
      `[admin] getAdminCollectionFlow(${slug}) failed: ${house.error?.message ?? products.error?.message}`,
    );
    return empty;
  }

  const parsedHouse = houseRow.safeParse(house.data ?? { flowStyle: null });
  const bottles: AdminFlowBottle[] = (products.data ?? []).flatMap((raw) => {
      const row = productRow.safeParse(raw);
      if (!row.success) return [];
      return [
        {
          slug: row.data.slug,
          name: row.data.name,
          cutoutUrl: row.data.bottleCutoutUrl,
          style: parseBottleFlowStyle(row.data.flowStyle, row.data.slug),
        },
      ];
  });
  // In the order the shop shows them, so the panel reads like the page.
  const positions = new Map(
    bottles.flatMap((b) => (b.style.position !== undefined ? [[b.slug, b.style.position] as const] : [])),
  );
  return {
    available: true,
    style: parseHouseFlowStyle(parsedHouse.success ? parsedHouse.data.flowStyle : null, slug),
    bottles: orderByPosition(bottles, flowOrderOf(slug), positions),
  };
}
