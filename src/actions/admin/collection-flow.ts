"use server";

/**
 * Save a fragrance collection's flow overrides — its house and every perfume
 * in it (`prompts/collections-flow-admin.md`).
 *
 * A Server Action is a public endpoint, so `requireAdmin()` is the first
 * statement and everything after it is checked here, not trusted from the
 * panel: the collection must be a fragrance collection, every perfume and door
 * bottle must belong to it, and every colour is a validated hex before it can
 * reach CSS. Values equal to the design are dropped (`stripHouseStyle()`), so
 * the columns hold only real overrides; an empty override is stored as NULL.
 */

import { z } from "zod";

import { requireAdmin } from "@/src/lib/admin/auth";
import { revalidateCollection } from "@/src/lib/admin/revalidate";
import {
  bottleFlowStyleSchema,
  houseFlowStyleSchema,
  stripBottleStyle,
  stripHouseStyle,
  toColumn,
} from "@/src/lib/collections/flow-style";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { AdminActionResult } from "@/src/schemas/admin";

import { UNCONFIGURED, fieldErrorsFrom } from "./shared";

const inputSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  house: houseFlowStyleSchema,
  bottles: z
    .array(z.object({ slug: z.string().trim().min(1).max(120), style: bottleFlowStyleSchema }))
    .max(60),
});

export async function updateCollectionFlow(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const { slug, house, bottles } = parsed.data;

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const [collection, members] = await Promise.all([
    supabase.from("Collection").select("slug, kind, categorySlug").eq("slug", slug).maybeSingle(),
    supabase.from("Product").select("slug").eq("collectionSlug", slug).is("deletedAt", null),
  ]);
  if (collection.error || members.error) {
    console.error(
      `[admin] updateCollectionFlow read failed (${actor.email}): ${collection.error?.message ?? members.error?.message}`,
    );
    return { ok: false, message: "The collection could not be read, so nothing was saved." };
  }
  if (!collection.data) return { ok: false, message: "That collection no longer exists." };
  if (collection.data.kind !== "FRAGRANCE") {
    return { ok: false, message: "Only fragrance collections have a flow." };
  }

  const own = new Set((members.data ?? []).map((row: { slug: string }) => row.slug));
  const fieldErrors: Record<string, string> = {};
  bottles.forEach((bottle, k) => {
    if (!own.has(bottle.slug)) fieldErrors[`bottles.${k}.slug`] = "This perfume is not in the collection.";
  });
  if (house.door) {
    (["left", "centre", "right"] as const).forEach((side) => {
      const chosen = house.door?.[side];
      if (chosen && !own.has(chosen)) fieldErrors[`house.door.${side}`] = "Choose a perfume from this collection.";
    });
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Some fields need attention.", fieldErrors };
  }

  // The perfumes first: a failure there leaves the house as it was.
  const writes = await Promise.all(
    bottles.map((bottle) =>
      supabase
        .from("Product")
        .update({ flowStyle: toColumn(stripBottleStyle(slug, bottle.slug, bottle.style)) })
        .eq("slug", bottle.slug)
        .eq("collectionSlug", slug),
    ),
  );
  const failed = writes.find((write) => write.error);
  if (failed?.error) {
    console.error(`[admin] updateCollectionFlow products rejected (${actor.email}): ${failed.error.message}`);
    revalidateCollection(slug, collection.data.categorySlug);
    return { ok: false, message: "Some perfumes could not be saved. Reload the page and try again." };
  }

  const { error } = await supabase
    .from("Collection")
    .update({ flowStyle: toColumn(stripHouseStyle(slug, house)) })
    .eq("slug", slug);
  if (error) {
    console.error(`[admin] updateCollectionFlow collection rejected (${actor.email}): ${error.message}`);
    revalidateCollection(slug, collection.data.categorySlug);
    return { ok: false, message: "The perfumes were saved but the house could not be. Try again." };
  }

  revalidateCollection(slug, collection.data.categorySlug);
  console.log(`[admin] collection flow updated by ${actor.email} → ${slug}`);
  return { ok: true, slug, message: "Collection flow saved." };
}
