/**
 * Snapshot every row `0084_hair_mist_range.sql` touches, before it runs.
 *
 *     npx tsx --env-file-if-exists=.env.local scripts/backup-hair-mist-rows.ts <out-dir>
 *
 * Room Spray becomes Hair Mist (prompts/hair-mist-under-body-care.md). That
 * migration renames slugs, rewrites copy in two languages, changes sizes and
 * SKUs and moves a collection between categories — on the production
 * database. This file is the way back: it writes one JSON file holding the
 * rows exactly as they were, so any of them can be restored by hand.
 *
 * - **Read-only.** `select` only; it opens no transaction and can change
 *   nothing.
 * - **Never into the repository.** The output directory is required and must
 *   lie outside this working tree: customer orders are among the rows, and a
 *   snapshot of production does not belong in git.
 * - The connection string is never printed (`redactUrl()`).
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { connectionString, redactUrl, withClient } from "./db";

const QUERIES: Readonly<Record<string, string>> = {
  collections: `select * from public."Collection" where slug in ('room-spray', 'body-mist', 'hair-mist')`,
  categories: `select * from public."Category" where slug in ('home-fragrance', 'body-care')`,
  products: `select id, slug, name, subtitle, subtitle_ar, description, description_ar, story, story_ar,
               format, format_ar, "productType", "volumeMl", "priceInCents", sku, "collectionSlug",
               "sortOrder", inventory, "inventoryOnline", "inventoryOffline"
             from public."Product"
             where "collectionSlug" in ('room-spray', 'body-mist', 'hair-mist')
                or slug like '%-room-spray' or slug like '%-hair-mist'
                or slug = 'temple-hearth-set'`,
  giftSetCopy: `select slug, subtitle_ar, description, description_ar, format, format_ar, includes, includes_ar
                from public."Product" where slug = 'temple-hearth-set'`,
  merchPages: `select * from public."MerchPage" where slug = 'all-collections'`,
  productImages: `select * from public."ProductImage" where "productSlug" like '%-room-spray' or "productSlug" = 'temple-hearth-set'`,
  ingredientUsage: `select * from public."IngredientUsage" where "productSlug" like '%-room-spray'`,
  scentProfileProducts: `select * from public."ScentProfileProduct" where "productSlug" like '%-room-spray'`,
  orderItems: `select id, "orderId", "productSlug", "productName", quantity from public."OrderItem" where "productSlug" like '%-room-spray'`,
  navLinks: `select * from public."NavLink" where "categorySlug" = 'home-fragrance' or "collectionSlug" = 'room-spray'`,
  promotionCollections: `select * from public.promotion_collections where "collectionSlug" = 'room-spray'`,
};

async function main(): Promise<void> {
  const target = process.argv[2];
  if (!target) {
    throw new Error("Pass the directory to write the snapshot into.");
  }

  const outDir = path.resolve(target);
  const repo = path.resolve(process.cwd());
  if (outDir === repo || outDir.startsWith(repo + path.sep)) {
    throw new Error("Refusing to write a production snapshot inside the repository.");
  }

  console.log(`Reading ${redactUrl(connectionString())}`);

  const snapshot = await withClient(async (client) => {
    const out: Record<string, unknown[]> = {};
    for (const [key, sql] of Object.entries(QUERIES)) {
      const { rows } = await client.query(sql);
      out[key] = rows;
    }
    return out;
  });

  const products = snapshot.products ?? [];
  if (products.length === 0) {
    throw new Error("Read no products — wrong database? Nothing written.");
  }

  await mkdir(outDir, { recursive: true });
  const file = path.join(
    outDir,
    `hair-mist-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
  );
  await writeFile(file, JSON.stringify({ takenAt: new Date().toISOString(), ...snapshot }, null, 2));

  for (const [key, rows] of Object.entries(snapshot)) {
    console.log(`  ${key.padEnd(22)} ${rows.length}`);
  }
  console.log(`Written: ${file}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
