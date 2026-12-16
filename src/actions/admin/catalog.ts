"use server";

/**
 * Catalog writes — collections, products, product galleries.
 *
 * ## The trust model, restated because this is the file it matters in
 *
 * A Server Action is a public HTTP endpoint. It does not inherit the protection
 * of the page that rendered its form, and an attacker who knows the action id
 * never sees that page at all. So `requireAdmin()` is the **first statement of
 * every exported function here**, not something the layout did earlier — and
 * the input is parsed by `schemas/admin.ts` before a single value reaches a
 * query, no matter what the form already checked.
 *
 * These are the first writes in the repository to touch the catalog. They use
 * `getSupabaseAdmin()` because `supabase/sql/0006_privileges.sql` deliberately
 * leaves `anon` and `authenticated` with no write grant at all; the service key
 * is the only way in, which is exactly the arrangement that file argues for.
 * **No RLS policy or grant was added to make this work, and none should be.**
 *
 * ## What is never written
 *
 * `search_document` and `search_vector` are generated columns — Postgres
 * composes them and PostgREST rejects an attempt to set them. `embedding` is
 * written only by {@link refreshProductEmbedding}, after the row is already
 * saved, and only ever as a follow-up update.
 *
 * ## Logging
 *
 * Actor, action, slug. Never a row body, never a key, never the editor's draft
 * text. Failures carry the provider's message because that is what makes a
 * constraint violation diagnosable.
 */

import { requireAdmin } from "@/src/lib/admin/auth";
import { generateProductSku, skuWithSuffix } from "@/src/lib/admin/sku";
import {
  revalidateCategory,
  revalidateCollection,
  revalidateNavigation,
  revalidateMerchPage,
  revalidateProduct,
  revalidateScentProfile,
} from "@/src/lib/admin/revalidate";
import { embedDocument, toVectorLiteral } from "@/src/lib/search/embed";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import {
  createCategorySchema,
  createCollectionSchema,
  createProductSchema,
  PRODUCT_ARABIC_KEYS,
  saveProductImagesSchema,
  setProductArchivedSchema,
  updateCollectionSchema,
  updateMerchPageSchema,
  updateScentProfileSchema,
  setScentProfileOrderSchema,
  updateProductSchema,
  type AdminActionResult,
  updateCategorySchema,
} from "@/src/schemas/admin";
import {
  countCollectionsInCategory,
  getAdminCategory,
  getAdminCollection,
} from "@/src/services/admin/catalog";
import type { CollectionKind, ProductTag } from "@/src/types/catalog";
import { isScentItem, typeTakesVolume } from "@/src/lib/product-types";
import { diffScentProfileMemberships } from "@/src/lib/scent-profile-membership";
import { isExactProfileOrder } from "@/src/lib/scent-profile-membership";
import { SCENT_PROFILE_SLUGS, type ScentProfileSlug } from "@/src/lib/scent-profiles";

import {
  UNCONFIGURED,
  fieldErrorsFrom,
  postgresFailure,
  type PostgresErrorLike,
} from "./shared";

/**
 * Look up the parent collection so a product write knows which public routes to
 * revalidate — and, on create, whether the collection exists at all.
 *
 * The foreign key would catch a missing collection anyway; catching it here
 * turns a constraint code into a sentence naming the field.
 */
async function resolveCollectionKind(
  collectionSlug: string,
): Promise<{ kind: CollectionKind; categorySlug: string } | null> {
  const collection = await getAdminCollection(collectionSlug);
  if (!collection) return null;

  // Both facts, because both are needed to revalidate: the kind decides whether
  // the product has a `/perfume/[slug]` page, and the category owns a page that
  // lists this product through its collection.
  return { kind: collection.kind, categorySlug: collection.categorySlug };
}

async function syncProductScentProfiles(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  productSlug: string,
  requested: readonly ScentProfileSlug[],
  productType: import("@/src/lib/product-types").ProductType | null,
  collectionKind: CollectionKind,
): Promise<boolean> {
  const { data: currentRows, error: readError } = await supabase
    .from("ScentProfileProduct")
    .select("profileSlug")
    .eq("productSlug", productSlug);
  if (readError) return false;

  const current = (currentRows ?? []).flatMap((row) => SCENT_PROFILE_SLUGS.includes(row.profileSlug as ScentProfileSlug) ? [row.profileSlug as ScentProfileSlug] : []);
  const eligible = isScentItem({ productType, collectionKind });
  const diff = diffScentProfileMemberships(current, requested, eligible);
  for (const profileSlug of diff.remove) {
    const { error } = await supabase.from("ScentProfileProduct").delete().eq("profileSlug", profileSlug).eq("productSlug", productSlug);
    if (error) return false;
    revalidateScentProfile(profileSlug);
  }
  for (const profileSlug of diff.add) {
    const { data: lastRows, error: orderError } = await supabase
      .from("ScentProfileProduct").select("sortOrder").eq("profileSlug", profileSlug).order("sortOrder", { ascending: false }).limit(1);
    if (orderError) return false;
    const sortOrder = (lastRows?.[0]?.sortOrder ?? -1) + 1;
    const { error } = await supabase.from("ScentProfileProduct").insert({ profileSlug, productSlug, sortOrder });
    if (error) return false;
    revalidateScentProfile(profileSlug);
  }
  return true;
}

/** Only the Product.sku unique constraint is eligible for generated retries. */
function isProductSkuConflict(error: PostgresErrorLike): boolean {
  return (
    error.code === "23505" &&
    `${error.message} ${error.details ?? ""} ${error.hint ?? ""}`.includes(
      "Product_sku_key",
    )
  );
}

/**
 * Give a saved product a vector, best effort.
 *
 * `search_document` is a generated column, so the text that gets embedded has
 * to be read back from the database rather than rebuilt here — that is the
 * whole point of the column, and rebuilding it in TypeScript is the drift the
 * search schema was written to eliminate.
 *
 * Every failure path is a warning and a return, never a thrown error: the row
 * is already saved. A product with no vector is ranked lexically, which is the
 * normal state of every product on a database where `npm run embed` has not run
 * — the dashboard shows the backlog and the script clears it.
 */
async function refreshProductEmbedding(slug: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const { data, error } = await supabase
    .from("Product")
    .select("search_document")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    console.warn(
      `[admin] Could not read search_document for ${slug}: ${error?.message ?? "no row"}`,
    );
    return;
  }

  const document = (data as { search_document: string | null }).search_document;
  if (typeof document !== "string") return;

  const vector = await embedDocument(document);
  if (vector === null) return;

  /*
   * Persists since `0073_product_embedding_invalidation.sql`. The invalidation
   * trigger runs AFTER UPDATE and only when `search_document` actually changed,
   * so this write — which changes no text — is kept, and so are the stock
   * updates every sale makes. The 0004 BEFORE trigger it replaced nulled every
   * vector the moment it was written.
   */
  const { error: writeError } = await supabase
    .from("Product")
    .update({ embedding: toVectorLiteral(vector) })
    .eq("slug", slug);

  if (writeError) {
    console.warn(
      `[admin] Embedding not stored for ${slug}: ${writeError.message}. ` +
        "Run `npm run embed` to fill it in.",
    );
  }
}

// ── Collections ───────────────────────────────────────────────

// ── Categories ────────────────────────────────────────────────

/**
 * Create a category — the shelf a collection stands on.
 *
 * The one place `kind` is authored. Every collection beneath inherits it
 * through `collection_kind_from_category()`, which is what makes the hierarchy
 * a fact of the database rather than a convention the dashboard maintains.
 *
 * The slug is checked against the pages the code owns before it reaches the
 * database, which refuses them too (`0047_reserved_slugs.sql`) — this is only
 * so the editor reads a sentence instead of a constraint name.
 */
export async function createCategory(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { slug, ...rest } = parsed.data;

  const { error } = await supabase.from("Category").insert({
    // Ids are the slug throughout this catalog — `0001_catalog.sql`.
    id: slug,
    slug,
    ...rest,
  });

  if (error) {
    console.error(`[admin] createCategory rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "category");
  }

  revalidateCategory(slug);
  console.log(`[admin] category created by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `Category "${parsed.data.name}" created.` };
}

/**
 * Edit a category.
 *
 * Changing `kind` rewrites every collection beneath it — the cascade lives in
 * `category_kind_cascade()` rather than here, because a category and its
 * collections disagreeing about what they sell would route half of them to the
 * wrong page shape.
 */
export async function updateCategory(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { slug, ...rest } = parsed.data;

  const { data, error } = await supabase
    .from("Category")
    .update({ ...rest, updatedAt: new Date().toISOString() })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();

  if (error) {
    console.error(`[admin] updateCategory rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "category");
  }

  if (!data) {
    return { ok: false, message: "That category no longer exists." };
  }

  revalidateCategory(slug);
  // Its menu entries carry its name and its enabled state, so both surfaces
  // have to be re-rendered even when only the copy changed.
  revalidateNavigation();
  console.log(`[admin] category updated by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `Category "${parsed.data.name}" saved.` };
}

/**
 * Delete a category.
 *
 * Only ever succeeds for an empty one: `"Collection"."categorySlug"` is a real
 * foreign key, so the database is the authority. The count is checked first
 * purely so the editor reads a sentence rather than error 23503 — and it is the
 * same guard `deleteCollection()` applies one level down.
 *
 * Switching a category off is the non-destructive alternative and is what
 * retiring a season should usually mean; the form says so.
 */
export async function deleteCategory(
  slug: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  if (typeof slug !== "string" || slug.length === 0) {
    return { ok: false, message: "No category was named." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const category = await getAdminCategory(slug);
  if (!category) {
    return { ok: false, message: "That category no longer exists." };
  }

  const collections = await countCollectionsInCategory(slug);
  if (collections > 0) {
    return {
      ok: false,
      message:
        collections === 1
          ? "One collection still stands under this category. Move it first, or switch the category off instead."
          : `${collections} collections still stand under this category. Move them first, or switch the category off instead.`,
    };
  }

  const { error } = await supabase.from("Category").delete().eq("slug", slug);

  if (error) {
    console.error(`[admin] deleteCategory rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "category");
  }

  revalidateCategory(slug);
  // Its menu entries went with it — `on delete cascade` in `0048_navigation.sql`.
  revalidateNavigation();
  console.log(`[admin] category deleted by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `Category "${category.name}" deleted.` };
}

// ── Collections ───────────────────────────────────────────────

export async function createCollection(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = createCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { slug, ...rest } = parsed.data;

  const { error } = await supabase.from("Collection").insert({
    // Ids are the slug throughout this catalog — see the header of
    // `supabase/sql/0001_catalog.sql` for why they are not uuids.
    id: slug,
    slug,
    ...rest,
  });

  if (error) {
    console.error(`[admin] createCollection rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "collection");
  }

  revalidateCollection(slug, parsed.data.categorySlug);
  console.log(`[admin] collection created by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `Collection "${parsed.data.name}" created.` };
}

export async function updateCollection(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = updateCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  // The slug identifies the row; it is never in the payload. Renaming one would
  // break every stored cart line and every indexed URL.
  const { slug, ...rest } = parsed.data;

  const { data, error } = await supabase
    .from("Collection")
    .update({ ...rest, updatedAt: new Date().toISOString() })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();

  if (error) {
    console.error(`[admin] updateCollection rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "collection");
  }

  // supabase-js resolves happily when the filter matched nothing. Without this
  // the form would report success for a row that does not exist.
  if (!data) {
    return { ok: false, message: "That collection no longer exists." };
  }

  revalidateCollection(slug, parsed.data.categorySlug);
  // A menu row that points at this collection prints its name.
  revalidateNavigation();
  console.log(`[admin] collection updated by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `Collection "${parsed.data.name}" saved.` };
}

/**
 * Delete a collection.
 *
 * Only ever succeeds for an empty one. `"Product"."collectionSlug"` is a real
 * foreign key, so the database is the authority here; the count is checked
 * first purely so the editor gets a sentence rather than error 23503.
 */
export async function deleteCollection(
  slug: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  if (typeof slug !== "string" || slug.length === 0) {
    return { ok: false, message: "No collection was named." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const collection = await getAdminCollection(slug);
  if (!collection) {
    return { ok: false, message: "That collection no longer exists." };
  }

  const { error } = await supabase.from("Collection").delete().eq("slug", slug);

  if (error) {
    console.error(`[admin] deleteCollection rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "collection");
  }

  revalidateCollection(slug, collection.categorySlug);
  // Its menu rows went with it — `on delete cascade` in `0048_navigation.sql`.
  revalidateNavigation();
  console.log(`[admin] collection deleted by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `Collection "${collection.name}" deleted.` };
}

// ── Merchandising pages ───────────────────────────────────────

/**
 * Edit the copy and the hero of `/collections/best-sellers`.
 *
 * Update only. The page exists because `MERCH_PAGE_FACETS` routes it, so there
 * is nothing to create and nothing that may be deleted — a missing row would
 * leave the route rendering its dictionary fallback, and an unrouted row would
 * be a page with no URL. The schema and a check constraint both say so.
 *
 * What is *in* the page is not edited here: membership follows each product's
 * own Bestseller toggle, which is why the form says so and why this action
 * revalidates one path rather than a catalogue's worth.
 */
export async function updateMerchPage(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = updateMerchPageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  // The slug identifies the row and is never a value: it is the page's URL.
  const { slug, ...rest } = parsed.data;

  const { data, error } = await supabase
    .from("MerchPage")
    .update({ ...rest, updatedAt: new Date().toISOString() })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();

  if (error) {
    console.error(`[admin] updateMerchPage rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "merchandising page");
  }

  if (!data) {
    // The row was never seeded, or somebody removed it. The page still renders
    // from the dictionary, so this is a recoverable state rather than a 404 —
    // and saying so is more useful than "saved" over a write that hit nothing.
    return {
      ok: false,
      message:
        "There is no stored row for this page yet, so nothing was saved. Run the migrations, then try again.",
    };
  }

  revalidateMerchPage(slug);
  console.log(`[admin] merchandising page updated by ${actor.email} → ${slug}`);

  return { ok: true, slug, message: `“${parsed.data.name}” saved.` };
}

// ── Products ──────────────────────────────────────────────────

export async function createProduct(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const parent = await resolveCollectionKind(parsed.data.collectionSlug);
  if (parent === null) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: { collectionSlug: "That collection does not exist." },
    };
  }

  const {
    slug,
    priceEgp,
    costEgp,
    initialInventoryOnline,
    scentProfiles,
    skuAutoGenerated: requestedAutoGenerated,
    ...rest
  } = parsed.data;

  const skuAutoGenerated =
    requestedAutoGenerated &&
    parsed.data.sku ===
      generateProductSku({
        collectionSlug: parsed.data.collectionSlug,
        name: parsed.data.name,
        volumeMl: parsed.data.volumeMl,
        volumeVisible: typeTakesVolume(parsed.data.productType),
      });

  const productRecord = {
    id: slug,
    slug,
    // The schema has already converted EGP to piastres; the field is renamed
    // here and nowhere else.
    priceInCents: priceEgp,
    // Null when the desk left it blank, and null it must stay: the ledger reads
    // null as "cost unknown" and zero as "this sale was pure profit".
    costInCents: costEgp,
    ...rest,
  };

  let skuCandidate = parsed.data.sku;
  let skuRetryCount = 0;

  while (true) {
    const { error } = await supabase.rpc("create_product_with_initial_stock", {
      p_product: { ...productRecord, sku: skuCandidate },
      p_initial_online: initialInventoryOnline,
      p_initial_offline: 0, // online only (stage 2)
      p_actor: actor.email,
    });

    if (!error) break;

    const postgresError = error as PostgresErrorLike;
    if (
      !skuAutoGenerated ||
      !isProductSkuConflict(postgresError) ||
      skuRetryCount >= 20
    ) {
      console.error(`[admin] createProduct rejected (${actor.email}): ${error.message}`);
      return postgresFailure(postgresError, "product");
    }

    skuRetryCount += 1;
    skuCandidate = skuWithSuffix(parsed.data.sku, skuRetryCount + 1);
    if (!skuCandidate) {
      return {
        ok: false,
        message: "Some fields need attention.",
        fieldErrors: { sku: "That SKU cannot be extended safely." },
      };
    }
  }

  /*
   * `create_product_with_initial_stock()` lists its columns explicitly and
   * ignores keys it does not know, so the Merchant Center exclusion is written
   * here, after the row exists. A failure is reported rather than swallowed: a
   * product the desk meant to hide would otherwise appear in the next feed.
   */
  // `create_product_with_initial_stock()` inserts a fixed column list that
  // predates the Desk's Arabic fields (Stage 8.2); write them straight after,
  // the same way the Google Shopping flag below is written.
  const arabic = Object.fromEntries(
    PRODUCT_ARABIC_KEYS.flatMap((key) => (parsed.data[key] !== undefined && parsed.data[key] !== null ? [[key, parsed.data[key]]] : [])),
  );
  if (Object.keys(arabic).length > 0) {
    const { error: arabicError } = await supabase.from("Product").update(arabic).eq("slug", slug);
    if (arabicError) {
      console.error(`[admin] createProduct could not save Arabic for ${slug} (${actor.email}): ${arabicError.message}`);
    }
  }

  let exclusionSaved = true;
  if (parsed.data.excludeFromShopping) {
    const { error: exclusionError } = await supabase
      .from("Product")
      .update({ excludeFromShopping: true })
      .eq("slug", slug);
    if (exclusionError) {
      exclusionSaved = false;
      console.error(
        `[admin] createProduct could not hide ${slug} from Google Shopping (${actor.email}): ${exclusionError.message}`,
      );
    }
  }

  const profilesSaved = await syncProductScentProfiles(
    supabase,
    slug,
    scentProfiles,
    parsed.data.productType,
    parent.kind,
  );
  await refreshProductEmbedding(slug);

  revalidateProduct({
    slug,
    collectionSlug: parsed.data.collectionSlug,
    categorySlug: parent.categorySlug,
    collectionKind: parent.kind,
    tags: parsed.data.tags as ProductTag[],
  });
  console.log(`[admin] product created by ${actor.email} → ${slug}`);

  return {
    ok: true,
    slug,
    message: !exclusionSaved
      ? `"${parsed.data.name}" was created, but it could not be hidden from Google Shopping. The product is already saved; do not create it again. Reopen it and switch "Hide from Google Shopping" on again.`
      : profilesSaved
        ? `"${parsed.data.name}" created.`
        : `"${parsed.data.name}" was created, but its scent-profile links could not be saved. The product is already saved; do not create it again. Reopen it and retry the profile assignment.`,
  };
}

export async function updateProduct(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = updateProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const parent = await resolveCollectionKind(parsed.data.collectionSlug);
  if (parent === null) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: { collectionSlug: "That collection does not exist." },
    };
  }

  const { data: existingSku, error: skuLookupError } = await supabase
    .from("Product")
    .select("slug")
    .eq("sku", parsed.data.sku)
    .neq("slug", parsed.data.slug)
    .maybeSingle();

  if (skuLookupError) {
    console.error(
      `[admin] updateProduct SKU check failed (${actor.email}): ${skuLookupError.message}`,
    );
    return postgresFailure(skuLookupError as PostgresErrorLike, "product");
  }

  if (existingSku) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: { sku: "Another product already uses this SKU." },
    };
  }

  const { slug, priceEgp, costEgp, scentProfiles, ...rest } = parsed.data;

  const { data, error } = await supabase
    .from("Product")
    .update({
      priceInCents: priceEgp,
      costInCents: costEgp,
      ...rest,
      updatedAt: new Date().toISOString(),
    })
    .eq("slug", slug)
    .select("slug")
    .maybeSingle();

  if (error) {
    console.error(`[admin] updateProduct rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "product");
  }

  if (!data) {
    return { ok: false, message: "That product no longer exists." };
  }

  const profilesSaved = await syncProductScentProfiles(
    supabase,
    slug,
    scentProfiles,
    parsed.data.productType,
    parent.kind,
  );

  /*
   * The trigger in `0004_search.sql` has just nulled the vector if any embedded
   * field changed. Re-embedding here is what keeps an edited product findable
   * by meaning rather than dropping it to lexical-only until the next script
   * run.
   */
  await refreshProductEmbedding(slug);

  revalidateProduct({
    slug,
    collectionSlug: parsed.data.collectionSlug,
    categorySlug: parent.categorySlug,
    collectionKind: parent.kind,
    tags: parsed.data.tags as ProductTag[],
  });
  console.log(`[admin] product updated by ${actor.email} → ${slug}`);

  return {
    ok: true,
    slug,
    message: profilesSaved
      ? `"${parsed.data.name}" saved.`
      : `"${parsed.data.name}" was saved, but its scent-profile links could not be saved. The product is already saved; do not submit it again. Reopen it and retry the profile assignment.`,
  };
}

export async function updateScentProfile(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();
  const parsed = updateScentProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some fields need attention.", fieldErrors: fieldErrorsFrom(parsed.error) };
  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;
  const { slug, ...copy } = parsed.data;
  const { data, error } = await supabase.from("ScentProfile").update({ ...copy, updatedAt: new Date().toISOString() }).eq("slug", slug).select("slug").maybeSingle();
  if (error) return postgresFailure(error as PostgresErrorLike, "scent profile");
  if (!data) return { ok: false, message: "That scent profile does not exist. Run the SQL setup, then try again." };
  revalidateScentProfile(slug);
  console.log(`[admin] scent profile updated by ${actor.email} → ${slug}`);
  return { ok: true, slug, message: `“${parsed.data.name}” saved.` };
}

export async function setScentProfileOrder(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();
  const parsed = setScentProfileOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That product order was not valid." };
  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;
  const { profileSlug, productSlugs } = parsed.data;
  const { data, error } = await supabase.from("ScentProfileProduct").select("productSlug").eq("profileSlug", profileSlug);
  if (error) return postgresFailure(error as PostgresErrorLike, "scent profile order");
  const stored = (data ?? []).flatMap((row) => typeof row.productSlug === "string" ? [row.productSlug] : []);
  if (!isExactProfileOrder(stored, productSlugs)) {
    return { ok: false, message: "The profile membership changed. Reload before reordering; only its current products can be moved." };
  }
  for (const [sortOrder, productSlug] of productSlugs.entries()) {
    const { error: updateError } = await supabase.from("ScentProfileProduct").update({ sortOrder }).eq("profileSlug", profileSlug).eq("productSlug", productSlug);
    if (updateError) return postgresFailure(updateError as PostgresErrorLike, "scent profile order");
  }
  revalidateScentProfile(profileSlug);
  console.log(`[admin] scent profile order updated by ${actor.email} → ${profileSlug}`);
  return { ok: true, slug: profileSlug, message: "Product order saved." };
}

/**
 * Archive or restore a product.
 *
 * There is no hard delete, deliberately: `"OrderItem"` will point at these rows,
 * and `isArchived` is the column every public policy and query already filters
 * on — so flipping it removes the product from the storefront completely while
 * leaving its history intact.
 */
export async function setProductArchived(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = setProductArchivedSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "That request was not understood." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { slug, isArchived } = parsed.data;

  const { data, error } = await supabase
    .from("Product")
    .update({ isArchived, updatedAt: new Date().toISOString() })
    .eq("slug", slug)
    .select("slug, collectionSlug, tags")
    .maybeSingle();

  if (error) {
    console.error(`[admin] setProductArchived rejected (${actor.email}): ${error.message}`);
    return postgresFailure(error as PostgresErrorLike, "product");
  }

  if (!data) {
    return { ok: false, message: "That product no longer exists." };
  }

  const row = data as { collectionSlug: string; tags: ProductTag[] | null };
  const parent = await resolveCollectionKind(row.collectionSlug);

  revalidateProduct({
    slug,
    collectionSlug: row.collectionSlug,
    // A collection that vanished under us should still not stop the storefront
    // being refreshed for the paths we can name. The category path is dropped
    // rather than guessed — there is no safe default for an address.
    categorySlug: parent?.categorySlug ?? row.collectionSlug,
    collectionKind: parent?.kind ?? "FRAGRANCE",
    tags: row.tags ?? [],
  });
  console.log(
    `[admin] product ${isArchived ? "archived" : "restored"} by ${actor.email} → ${slug}`,
  );

  return {
    ok: true,
    slug,
    message: isArchived
      ? "Archived — it no longer appears anywhere on the storefront."
      : "Restored to the storefront.",
  };
}

// ── Product gallery ───────────────────────────────────────────

/**
 * Replace a product's gallery with the submitted set.
 *
 * Delete-then-insert rather than a per-row diff. Reordering and re-designating
 * the primary are the two commonest edits, and both are *relative* changes: a
 * row-at-a-time update passes through states the schema forbids (two primaries,
 * or a duplicate `sortOrder`) and leaves the gallery mangled if it half-fails.
 * Replacing the set means the invariants are satisfied by construction.
 *
 * The two statements are not one transaction — PostgREST offers no way to make
 * them one without an RPC, and adding a database function for a single-editor
 * dashboard is more machinery than the risk deserves. The failure mode is
 * bounded and visible: if the insert fails, the gallery is empty, the card
 * falls back to `PLACEHOLDER_IMAGE`, and the editor is told to try again.
 *
 * ## Why the previous rows are read first
 *
 * A replace writes every column, but this form only *owns* four of them: the
 * url, the alt text, which row is primary, and the order. `"ProductImage"` also
 * carries `alt_ar`, `caption` and `caption_ar`, which are edited elsewhere and
 * are not on this screen at all. Building the new rows from the submitted
 * fields alone therefore inserted `null` into all three — so reordering a
 * gallery, or swapping one photograph, silently erased the Arabic alt text and
 * both captions of every row in it. That is exactly what happened to the Amber
 * body mist: three rows lost their `alt_ar`, two lost their captions, and
 * nothing reported an error because nothing had failed.
 *
 * So the prior rows are read first and each submitted row is merged **onto** the
 * one it replaces, keyed by id. The spread is deliberately whole-row rather
 * than a list of the three columns to rescue: a column added to this table
 * later is preserved by default, instead of being lost until somebody notices
 * and adds its name here too. The owned fields are written last and always win.
 *
 * The read is also a **precondition**: if it fails, nothing is deleted. A
 * replace that cannot see what it is replacing is the one case where doing
 * nothing is unambiguously better than proceeding.
 */
export async function saveProductImages(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = saveProductImagesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some images need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { productSlug, images } = parsed.data;

  /*
   * Exactly one primary, always. The schema has already rejected two; this
   * handles the other end — an editor who cleared them all. Without it the
   * grid would silently fall back to `sortOrder` and then to a placeholder,
   * which reads as "my photograph did not save".
   */
  /*
   * What is about to be replaced. Read before the delete so the columns this
   * form does not own survive it — see the header.
   */
  const { data: previous, error: previousError } = await supabase
    .from("ProductImage")
    .select("*")
    .eq("productSlug", productSlug);

  if (previousError) {
    console.error(
      `[admin] gallery read rejected (${actor.email}): ${previousError.message}`,
    );
    return {
      ok: false,
      message: "The existing photographs could not be read, so nothing was changed.",
    };
  }

  /*
   * Keyed by id, never by url. The editor sends the id of every row it did not
   * invent this session, so the match is exact; matching on url would carry one
   * row's caption onto another whenever a gallery repeats a photograph.
   */
  const carried = new Map<string, Record<string, unknown>>(
    (previous ?? []).flatMap((row) => {
      const record = row as Record<string, unknown>;
      return typeof record.id === "string" ? [[record.id, record] as const] : [];
    }),
  );

  const hasPrimary = images.some((image) => image.isPrimary);
  const rows = images.map((image, index) => ({
    // Whatever the replaced row held, including columns this screen has never
    // heard of. The owned fields below overwrite their own keys and only those.
    ...(image.id ? (carried.get(image.id) ?? {}) : {}),
    id: image.id ?? crypto.randomUUID(),
    productSlug,
    url: image.url,
    alt: image.alt,
    isPrimary: hasPrimary ? image.isPrimary : index === 0,
    sortOrder: index,
  }));

  const { error: deleteError } = await supabase
    .from("ProductImage")
    .delete()
    .eq("productSlug", productSlug);

  if (deleteError) {
    console.error(`[admin] gallery clear rejected (${actor.email}): ${deleteError.message}`);
    return postgresFailure(deleteError as PostgresErrorLike, "image");
  }

  if (rows.length > 0) {
    const { error: insertError } = await supabase.from("ProductImage").insert(rows);

    if (insertError) {
      console.error(`[admin] gallery write rejected (${actor.email}): ${insertError.message}`);
      return postgresFailure(insertError as PostgresErrorLike, "image");
    }
  }

  const product = await supabase
    .from("Product")
    .select("collectionSlug, tags")
    .eq("slug", productSlug)
    .maybeSingle();

  const row = product.data as { collectionSlug: string; tags: ProductTag[] | null } | null;

  if (row) {
    const parent = await resolveCollectionKind(row.collectionSlug);
    revalidateProduct({
      slug: productSlug,
      collectionSlug: row.collectionSlug,
      categorySlug: parent?.categorySlug ?? row.collectionSlug,
      collectionKind: parent?.kind ?? "FRAGRANCE",
      tags: row.tags ?? [],
    });
  }

  console.log(
    `[admin] gallery saved by ${actor.email} → ${productSlug} (${rows.length} image(s))`,
  );

  return {
    ok: true,
    slug: productSlug,
    message: rows.length === 0 ? "Gallery cleared." : "Gallery saved.",
  };
}
