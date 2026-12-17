import "server-only";

import { z } from "zod";

import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { GiftCard } from "@/src/lib/gift";
import type { Locale } from "@/src/lib/i18n/config";
import type { CartLine } from "@/src/providers/cart-provider";
import { parseList } from "@/src/schemas/db/orders";

/**
 * The server copy of a signed-in customer's bag (`"SavedBag"`, 0115), and the
 * reads the bag-reminder letter needs (prompts/payment-and-bag-reminders.md,
 * part 2).
 *
 * Every function here runs on the secret client and is called only by the
 * `saveBag`/`restoreSavedBag` actions and the `bag-reminders` cron. Nothing here
 * is rendered into a page.
 */

function logFailure(query: string, message: string): void {
  console.error(`[saved-bags] ${query} failed: ${message}`);
}

/** Write one customer's bag. Never throws: the bag in the browser is the truth. */
export async function saveBagFor(
  clerkUserId: string,
  lines: readonly CartLine[],
  gifts: readonly GiftCard[],
  locale: Locale,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { error } = await supabase.rpc("save_bag", {
    clerk_user_id: clerkUserId,
    bag_lines: lines,
    bag_gifts: gifts,
    bag_locale: locale,
  });

  if (error) {
    logFailure("saveBagFor", error.message);
    return false;
  }
  return true;
}

/** Clerk ids of bags due a reminder. Decided in Postgres; see 0115. */
export async function listBagsAwaitingReminder(
  minHours: number,
  maxHours: number,
  maxRows: number,
): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("bags_awaiting_reminder", {
    min_hours: minHours,
    max_hours: maxHours,
    max_rows: maxRows,
  });

  if (error) {
    logFailure("listBagsAwaitingReminder", error.message);
    return [];
  }

  const parsed = z.array(z.string()).safeParse(data);
  return parsed.success ? parsed.data : [];
}

/** Claim one bag before writing about it. `false` means do not send. */
export async function markBagReminded(clerkUserId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { data, error } = await supabase.rpc("mark_bag_reminded", {
    clerk_user_id: clerkUserId,
  });

  if (error) {
    logFailure("markBagReminded", error.message);
    return false;
  }
  return data === true;
}

// ── Reading a bag back ────────────────────────────────────────

const storedLineSchema = z.object({
  productId: z.string().min(1).max(128),
  quantity: z.number().int().positive(),
});

const storedGiftSchema = z.object({
  productId: z.string().min(1).max(128),
  recipient: z.string().default(""),
  message: z.string().default(""),
});

const liveProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  volumeMl: z.number().nullable().default(null),
  inventory: z.number(),
});

type LiveProduct = z.infer<typeof liveProductSchema>;

/** Products that can still be bought, by id. */
async function liveProducts(ids: readonly string[]): Promise<Map<string, LiveProduct>> {
  const supabase = getSupabaseAdmin();
  if (!supabase || ids.length === 0) return new Map();

  const { data, error } = await supabase
    .from("Product")
    .select('id, slug, name, "volumeMl", inventory')
    .in("id", [...new Set(ids)])
    .eq("isArchived", false)
    .is("deletedAt", null)
    .gt("inventory", 0);

  if (error) {
    logFailure("liveProducts", error.message);
    return new Map();
  }

  return new Map(
    parseList(data, (row) => {
      const parsed = liveProductSchema.safeParse(row);
      return parsed.success ? parsed.data : null;
    }).map((product) => [product.id, product]),
  );
}

/** Primary photo per slug. A product without one simply shows no thumbnail. */
async function primaryImages(slugs: readonly string[]): Promise<Map<string, string>> {
  const supabase = getSupabaseAdmin();
  if (!supabase || slugs.length === 0) return new Map();

  const { data, error } = await supabase
    .from("ProductImage")
    .select("productSlug, url")
    .in("productSlug", [...slugs])
    .eq("isPrimary", true);

  if (error) {
    logFailure("primaryImages", error.message);
    return new Map();
  }

  const rows = z
    .array(z.object({ productSlug: z.string(), url: z.string() }))
    .catch([])
    .parse(data);

  return new Map(rows.map((row) => [row.productSlug, row.url]));
}

export interface BagReminderItem {
  name: string;
  volumeMl: number | null;
  quantity: number;
  imageUrl: string | null;
}

export interface BagReminderRecipient {
  bagId: string;
  email: string;
  firstName: string | null;
  locale: Locale;
  unsubscribeToken: string;
  /** Only what can still be bought. Empty means: do not send. */
  items: BagReminderItem[];
}

const recipientSchema = z.object({
  bagId: z.string(),
  email: z.string().email(),
  firstName: z.string().nullable().default(null),
  locale: z.enum(["en", "ar"]),
  lines: z.array(z.unknown()).default([]),
  unsubscribeToken: z.string().min(16),
});

/** The reader and their bag, resolved against today's catalogue. */
export async function getBagReminderRecipient(
  clerkUserId: string,
): Promise<BagReminderRecipient | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("bag_reminder_recipient", {
    clerk_user_id: clerkUserId,
  });

  if (error) {
    logFailure("getBagReminderRecipient", error.message);
    return null;
  }

  const parsed = recipientSchema.safeParse(data);
  if (!parsed.success) return null;

  const lines = parseList(parsed.data.lines, (row) => {
    const line = storedLineSchema.safeParse(row);
    return line.success ? line.data : null;
  });

  const products = await liveProducts(lines.map((line) => line.productId));
  const images = await primaryImages([...products.values()].map((product) => product.slug));

  const items: BagReminderItem[] = [];
  for (const line of lines) {
    const product = products.get(line.productId);
    if (!product) continue;
    items.push({
      name: product.name,
      volumeMl: product.volumeMl,
      quantity: Math.min(line.quantity, product.inventory),
      imageUrl: images.get(product.slug) ?? null,
    });
  }

  return {
    bagId: parsed.data.bagId,
    email: parsed.data.email,
    firstName: parsed.data.firstName,
    locale: parsed.data.locale,
    unsubscribeToken: parsed.data.unsubscribeToken,
    items,
  };
}

export interface RestorableBag {
  lines: { productId: string; quantity: number; maxQuantity: number }[];
  gifts: { productId: string; recipient: string; message: string }[];
  dropped: number;
}

/**
 * A saved bag, by the random id a signed link carries, as the browser can merge
 * it: today's stock, live products only, cards only for bottles that came back.
 */
export async function getRestorableBag(bagId: string): Promise<RestorableBag | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("SavedBag")
    .select("lines, gifts")
    .eq("id", bagId)
    .maybeSingle();

  if (error) {
    logFailure("getRestorableBag", error.message);
    return null;
  }
  if (!data) return null;

  const row = z
    .object({ lines: z.array(z.unknown()).catch([]), gifts: z.array(z.unknown()).catch([]) })
    .parse(data);

  const lines = parseList(row.lines, (value) => {
    const line = storedLineSchema.safeParse(value);
    return line.success ? line.data : null;
  });
  const products = await liveProducts(lines.map((line) => line.productId));

  const restored: RestorableBag["lines"] = [];
  let dropped = 0;

  for (const line of lines) {
    const product = products.get(line.productId);
    const quantity = product ? Math.min(line.quantity, product.inventory) : 0;
    dropped += line.quantity - quantity;
    if (!product || quantity === 0) continue;
    restored.push({ productId: product.id, quantity, maxQuantity: product.inventory });
  }

  const room = new Map(restored.map((line) => [line.productId, line.quantity]));
  const gifts: RestorableBag["gifts"] = [];

  for (const value of row.gifts) {
    const gift = storedGiftSchema.safeParse(value);
    if (!gift.success || gift.data.message.trim().length === 0) continue;

    const left = room.get(gift.data.productId) ?? 0;
    if (left === 0) continue;
    room.set(gift.data.productId, left - 1);
    gifts.push(gift.data);
  }

  return { lines: restored, gifts, dropped };
}
