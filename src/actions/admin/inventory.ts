"use server";

/**
 * Stock corrections.
 *
 * Separate from `./orders.ts` because the two move stock for opposite reasons.
 * An order consumes units and must do so under a lock, inside the same
 * transaction that records the sale — that is why it goes through
 * `place_order()`. Everything here is a human telling the database what
 * happened away from the website: a delivery arriving, or stock recounted.
 *
 * ## One count, and a ledger
 *
 * Online only since 2026-12-15 (prompts/admin-people-benefits-stage-2.md).
 * `supabase/sql/0042_inventory_channels.sql` split stock into online and
 * offline; the shop now sells from `"inventoryOnline"` alone and the offline
 * sale and transfer actions were removed. Every function below
 * goes through a database function that writes an `"InventoryMovement"` row in
 * the same transaction as the change, so no path in this file can alter a count
 * without leaving a record of why.
 *
 * Same contract as every action in this directory: `requireAdmin()` first,
 * Zod before the query, the provider's message to the log and a sentence to
 * the editor.
 */

import { z } from "zod";

import { requireAdmin } from "@/src/lib/admin/auth";
import { addStockMovement } from "@/src/lib/admin/stock-movement";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import {
  adjustInventorySchema,
  receiveStockSchema,
  type AdminActionResult,
} from "@/src/schemas/orders";

import {
  UNCONFIGURED,
  fieldErrorsFrom,
  postgresFailure,
  revalidateProductsBySlug,
} from "./shared";

/**
 * Set a product's stock to a counted figure.
 *
 * Absolute, not a delta, and deliberately so: this is the control an editor
 * uses after counting the shelf, and "set it to what I counted" is the only
 * instruction that stays correct on a page that was left open while sales came
 * in. A delta would silently double-apply.
 */
export async function adjustInventory(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = adjustInventorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { error } = await supabase.rpc("set_channel_stock", {
    p_slug: parsed.data.slug,
    p_channel: parsed.data.channel,
    p_quantity: parsed.data.inventory,
    p_reason: "Counted correction",
    p_actor: actor.email,
  });

  if (error) {
    console.error(`[admin] adjustInventory failed: ${error.message}`);
    return postgresFailure(error, "product");
  }

  console.info(
    `[admin] ${actor.email} set ${parsed.data.channel} stock for ${parsed.data.slug} to ${parsed.data.inventory}`,
  );

  await revalidateProductsBySlug([parsed.data.slug]);

  return {
    ok: true,
    slug: parsed.data.slug,
    message: `Stock set to ${parsed.data.inventory}.`,
  };
}

/** New stock arriving. */
export async function receiveStock(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = receiveStockSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const movement = await addStockMovement({
    slug: parsed.data.slug,
    channel: parsed.data.channel,
    quantity: parsed.data.quantity,
    reason: "restock",
    actor: actor.email,
  });

  if (!movement.ok) return { ok: false, message: movement.message };

  console.info(
    `[admin] ${actor.email} received ${parsed.data.quantity} into ${parsed.data.channel} for ${parsed.data.slug}`,
  );

  await revalidateProductsBySlug([parsed.data.slug]);

  return {
    ok: true,
    slug: parsed.data.slug,
    message: `${parsed.data.quantity} added to stock.`,
  };
}

const deliverySchema = z.object({
  note: z.string().trim().max(120, "Please keep the note under 120 characters.").default(""),
  lines: z
    .array(
      z.object({
        slug: z.string().trim().regex(/^[a-z0-9-]{1,80}$/, "That is not a product."),
        quantity: z.coerce.number().int("Whole bottles only.").min(1).max(100_000, "That quantity looks like a typing mistake."),
      }),
    )
    .min(1, "Enter how many arrived for at least one product.")
    .max(200, "At most 200 products in one delivery."),
});

/**
 * Receive a delivery — many products in one save (Stage 8.5,
 * prompts/admin-catalogue-redesign.md).
 *
 * Each line goes through the same `add_stock_movement()` as "Add stock" on a
 * single product, so every product gets its own Stock history line, with the
 * note as its reason ("Delivery — Grasse, December") and the admin as its
 * actor. Lines are written one by one; if one fails, the others still land
 * and the result names the one to retry — nothing is half-written within a
 * product.
 */
export async function receiveDelivery(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = deliverySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const reason = parsed.data.note ? `Delivery — ${parsed.data.note}` : "Delivery received";
  const done: string[] = [];
  const failed: string[] = [];
  let bottles = 0;

  for (const line of parsed.data.lines) {
    const movement = await addStockMovement({
      slug: line.slug,
      channel: "ONLINE",
      quantity: line.quantity,
      reason,
      actor: actor.email,
    });
    if (movement.ok) {
      done.push(line.slug);
      bottles += line.quantity;
    } else {
      failed.push(line.slug);
    }
  }

  if (done.length > 0) await revalidateProductsBySlug(done);
  console.info(`[admin] ${actor.email} received a delivery: ${done.length} products, ${bottles} bottles, ${failed.length} failed`);

  if (failed.length > 0) {
    return {
      ok: false,
      message: `${bottles} bottles added to ${done.length} products. Not added: ${failed.join(", ")} — try those again.`,
    };
  }
  return {
    ok: true,
    slug: done[0] ?? "delivery",
    message: `${bottles} ${bottles === 1 ? "bottle" : "bottles"} added to ${done.length} ${done.length === 1 ? "product" : "products"}.`,
  };
}
