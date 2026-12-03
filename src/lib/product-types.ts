/**
 * The product types — what an object *is*.
 *
 * A product type is **what an object is**, as opposed to the shelf it is sold
 * from. A Body Mist and a Hair Mist are kinds of thing; Body Care is the
 * category they are sold under.
 *
 * ## This file no longer routes anything
 *
 * It used to. `/collections/body-mist` and `/collections/room-spray` were
 * assembled by `/collections/[slug]` from `PRODUCT_TYPES` and a query on this
 * column, because a product points at exactly one collection and making Body
 * Mist a collection would have emptied Body Care.
 *
 * `0045_category.sql` removed that constraint by giving Body Care a level of its
 * own, and `0046_range_collections.sql` turned Body Mist and Room Spray into
 * real `"Collection"` rows beneath it. Those two pages are now rows an editor
 * can rename, rewrite and photograph — and "Body Cream" is a row rather than an
 * `alter type` migration plus four code edits.
 *
 * What is left here is the column's vocabulary: the values, and which range each
 * belongs to. `"Product"."productType"` and its trigger are untouched, because
 * "this object is a mist" is still a true and useful fact that nothing else in
 * the schema records.
 *
 * ## Why membership is not derived
 *
 * Unlike a scent profile, which the schema can already answer through
 * `Ingredient` → `IngredientUsage`, nothing in the catalogue implies that a
 * given product is a mist rather than a cream. It is a fact about the object
 * that only a human knows, so it is stored — as `"Product"."productType"`, a
 * typed column, not as the display string in `format`.
 */

import type { CollectionKind } from "@/src/types/catalog";
import type { Dictionary } from "@/src/lib/i18n/dictionaries/en";

/**
 * The stored enum, mirroring `public."ProductType"` after
 * `0052_product_type_and_volume.sql`.
 *
 * Eight values doing one job — naming what an object *is*. The first five are
 * what the house sells beside its fragrances, added when the catalogue grew to
 * hold objects that are not measured in millilitres at all. `BODY_MIST` and
 * `HAIR_MIST` additionally name a range and have a page of their own. See
 * {@link PRODUCT_TYPES} for why that list is shorter than this one.
 *
 * `ROOM_SPRAY` is **retired** (`0084_hair_mist_range.sql` turned the four room
 * sprays into hair mists) but stays: Postgres cannot drop an enum value safely,
 * and a row read with an unknown value would fail validation. It is no longer
 * offered for new products — see {@link RETIRED_PRODUCT_TYPES}.
 */
export const PRODUCT_TYPE_VALUES = [
  "PERFUME",
  "GIFT",
  "BOX",
  "ANTIQUE",
  "DECORATIVE",
  "BODY_MIST",
  "HAIR_MIST",
  "ROOM_SPRAY",
] as const;

export type ProductType = (typeof PRODUCT_TYPE_VALUES)[number];

/**
 * Values kept for the rows that may still carry them, but not offered when an
 * editor chooses a type. The admin picker shows a retired value only on a
 * product that already has it, so nothing is silently re-typed on save.
 */
export const RETIRED_PRODUCT_TYPES: readonly ProductType[] = ["ROOM_SPRAY"];

/** Whether a catalog object is allowed in scent usage and scent-profile surfaces. */
export function isScentItem(input: {
  productType: ProductType | null;
  collectionKind: CollectionKind | null;
}): boolean {
  if (input.collectionKind === "DISCOVERY" || input.collectionKind === "GIFT") {
    return false;
  }

  if (
    input.productType === "PERFUME" ||
    input.productType === "BODY_MIST" ||
    input.productType === "HAIR_MIST" ||
    input.productType === "ROOM_SPRAY"
  ) {
    return true;
  }

  return (
    input.productType === null &&
    (input.collectionKind === "FRAGRANCE" ||
      input.collectionKind === "BODY" ||
      input.collectionKind === "HOME")
  );
}

/** The types that name a range, and so answer to a collection kind. */
export type RangeProductType = Extract<ProductType, "BODY_MIST" | "HAIR_MIST">;

/**
 * What the dashboard calls each value.
 *
 * English only, like every other admin string. Nothing on the storefront prints
 * a product type — a card states its concentration or its format line, which is
 * a different question — so there is no dictionary entry to keep in step.
 */
export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  PERFUME: "Perfume",
  GIFT: "Gift",
  BOX: "Box",
  ANTIQUE: "Antique",
  DECORATIVE: "Decorative item",
  BODY_MIST: "Body Mist",
  HAIR_MIST: "Hair Mist",
  ROOM_SPRAY: "Room Spray (retired)",
};

/** Product type label for the admin ingredient picker, with a safe range fallback. */
export function adminTypeLabel(
  productType: ProductType | null,
  collectionSlug: string,
): string {
  if (productType !== null) return PRODUCT_TYPE_LABELS[productType];
  return collectionSlug.trim() || "Unknown collection";
}

/**
 * What the **storefront** calls a product of a given type, and — when no type
 * is stored — of a given collection kind.
 *
 * Deliberately not {@link PRODUCT_TYPE_LABELS}, which is the dashboard's
 * English. The storefront speaks two languages, so its labels live in the
 * dictionaries (`product.productTypes`, `product.collectionKinds`) and arrive
 * here as an argument rather than being reached for.
 *
 * The fallback is what stops a row rendering blank: `"productType"` is nullable
 * and every product saved before the column was offered carries none, so a
 * usage with no type states its range instead of stating nothing.
 */
export function usageTypeLabel(
  usage: {
    productType: ProductType | null;
    collectionKind: CollectionKind;
  },
  labels: {
    productTypes: Record<ProductType, string>;
    collectionKinds: Record<CollectionKind, string>;
  },
): string {
  return usage.productType === null
    ? labels.collectionKinds[usage.collectionKind]
    : labels.productTypes[usage.productType];
}

/**
 * The types measured in millilitres, and so required to state a volume.
 *
 * The TypeScript twin of the rule `product_type_matches_kind()` enforces since
 * `0052_product_type_and_volume.sql`. The database is the authority; this exists
 * so the form can hide a field rather than let an editor discover the constraint
 * by tripping over it.
 */
const VOLUME_BEARING_TYPES: readonly ProductType[] = [
  "PERFUME",
  "BODY_MIST",
  "HAIR_MIST",
  "ROOM_SPRAY",
];

/**
 * Whether a product of this type must state a volume.
 *
 * `null` — a product saved before the column was offered, or one whose type an
 * editor has not chosen — keeps the original rule. Every row in the catalogue
 * predates the type and carries a volume, so treating "not stated" as
 * "measured" is what stops the whole catalogue becoming invalid on the way in.
 */
export function typeTakesVolume(type: ProductType | null): boolean {
  return type === null || VOLUME_BEARING_TYPES.includes(type);
}

/**
 * Whether a product of this type has a fragrance pyramid and a concentration.
 *
 * An antique has no top note. The three note lists and the concentration select
 * are hidden together because they answer the same question — what does this
 * smell of — and a type that has no answer to it should not be asked four
 * times.
 */
export function typeIsScented(type: ProductType | null): boolean {
  return type === null || type === "PERFUME" || VOLUME_BEARING_TYPES.includes(type);
}

/** Whether this type is a set, and so lists what it contains. */
export function typeHasContents(type: ProductType | null): boolean {
  return type === null || type === "GIFT" || type === "BOX";
}

/**
 * The slug of the collection this type is sold from.
 *
 * No longer a route this file owns — it is a `"Collection"` row's slug since
 * `0046_range_collections.sql` — but kept as the link between the column's
 * vocabulary and the shelf, which is what `parentSlug` below points at.
 */
export type ProductTypeSlug = "body-mist" | "hair-mist";

/**
 * One product type: its stored value, its page, and the range it belongs to.
 *
 * `parentKind` is what lets the Nav build its disclosures from this table
 * rather than from a second hand-kept list, and it is the same fact the
 * database trigger enforces — a `BODY_MIST` in a `HOME` collection is rejected
 * there, so these two can never quietly disagree.
 */
export interface ProductTypeEntry {
  slug: ProductTypeSlug;
  value: RangeProductType;
  parentKind: Extract<CollectionKind, "BODY" | "HOME">;
  /**
   * The **category** this type is sold under — `body-care`.
   *
   * It named a collection before the restructure, because the range *was* one.
   * The value is unchanged: `0045` seeded each category at the slug its range
   * collection used to hold, precisely so nothing that pointed at it had to
   * move.
   */
  parentSlug: string;
  /** The dictionary key its page copy is written under. */
  copyKey: keyof Dictionary["collections"]["productTypes"];
  /** The dictionary key the Nav and Footer print its row under. */
  navKey: keyof Dictionary["nav"]["collectionItems"];
}

/**
 * The types that name a **range**, in the order the Nav prints them.
 *
 * Deliberately shorter than {@link PRODUCT_TYPE_VALUES}. An entry here means the
 * type has a `"Collection"` row, a page, a Nav disclosure and copy in both
 * dictionaries; `PERFUME`, `GIFT`, `BOX`, `ANTIQUE` and `DECORATIVE` have none
 * of those, because they describe an object rather than a shelf it is sold from.
 * Adding a value to the enum therefore does not oblige anybody to add a row
 * here, and the two lists are not out of step when they differ.
 */
export const PRODUCT_TYPES: readonly ProductTypeEntry[] = [
  {
    slug: "body-mist",
    value: "BODY_MIST",
    parentKind: "BODY",
    parentSlug: "body-care",
    copyKey: "bodyMist",
    navKey: "bodyMist",
  },
  {
    slug: "hair-mist",
    value: "HAIR_MIST",
    parentKind: "BODY",
    parentSlug: "body-care",
    copyKey: "hairMist",
    navKey: "hairMist",
  },
];

/*
 * `PRODUCT_TYPE_SLUGS` and `parseProductTypeSlug()` were here, and are gone with
 * the routing they served: `/collections/[slug]` resolves these two addresses
 * from `"Collection"` now, so a narrowing function for them would be a second
 * answer to a question the database already answers.
 */

/** The types belonging to one range, for the Nav fallback's disclosures. */
export function productTypesForKind(
  kind: CollectionKind,
): readonly ProductTypeEntry[] {
  return PRODUCT_TYPES.filter((entry) => entry.parentKind === kind);
}
