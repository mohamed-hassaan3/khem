/**
 * One catalogue product, as Google Merchant Center needs to see it.
 *
 * Channel-agnostic on purpose (prompts/google-merchant-feed.md, D12):
 * {@link toMerchantProduct} decides *what* each attribute is, and the transport
 * is somebody else's job — `src/lib/merchant/rss.ts` writes the scheduled-fetch
 * feed today; a Merchant API push later maps the same {@link MerchantProduct}
 * to the API's `ProductInput` without re-deciding a single value.
 *
 * ## Rules
 *
 * - **Nothing is invented.** Every attribute comes from a stored row, a stated
 *   policy constant, or {@link offerFacts}. An absent fact is an absent
 *   attribute.
 * - **Price and stock come only from {@link offerFacts}** — the function the
 *   product page's structured data reads — so the feed and the page cannot
 *   disagree.
 * - **English only.** The feed targets Egypt / English / EGP; the `/ar` pages
 *   are not listed.
 *
 * Pure: no React, no server imports.
 */

import type { DeliveryTerms } from "@/src/lib/cart";
import { localizePath } from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { offerFacts } from "@/src/lib/merchant/offer";
import type { ProductType } from "@/src/lib/product-types";
import { productHref } from "@/src/lib/routes";
import type { CollectionKind, Concentration } from "@/src/types/catalog";
import type { ProductPromotion } from "@/src/types/marketing";

/** The brand as printed on the packaging — also the JSON-LD `Brand.name`. */
export const PRODUCT_BRAND = "KHEM";

/** What the feed service hands over, already parsed and English-resolved. */
export interface MerchantSourceProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  sku: string;
  priceInCents: number;
  inventory: number;
  volumeMl: number | null;
  concentration: Concentration | null;
  format: string | null;
  productType: ProductType | null;
  includes: readonly string[];
  topNotes: readonly string[];
  heartNotes: readonly string[];
  baseNotes: readonly string[];
  collectionKind: CollectionKind;
  collectionName: string;
  categoryName: string | null;
  /** Gallery order; the primary first. Stored images only — never a placeholder. */
  imageUrls: readonly string[];
  promotion: ProductPromotion | null;
  /** The running promotion's start, when it has one (ISO). */
  promotionStartsAt: string | null;
}

export interface MerchantMoney {
  /** Piastres. */
  amountInCents: number;
  currency: "EGP";
}

export interface MerchantProductDetail {
  section: string;
  name: string;
  value: string;
}

export interface MerchantProduct {
  offerId: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  additionalImageLinks: string[];
  availability: "in_stock" | "out_of_stock";
  price: MerchantMoney;
  salePrice: MerchantMoney | null;
  /** Both ends ISO-8601, or `null` when the sale has no stated window. */
  salePriceEffectiveDate: { start: string; end: string } | null;
  brand: string;
  mpn: string;
  /** True: brand + MPN identify every product (no GTINs — owner, 2026-12-12). */
  identifierExists: true;
  condition: "new";
  /** The house's own taxonomy, most general first. */
  productType: string[];
  /** Google product taxonomy id. */
  googleProductCategory: string;
  productDetails: MerchantProductDetail[];
}

/** English labels, the same words the storefront's `en` dictionary prints. */
const CONCENTRATION_LABELS: Record<Concentration, string> = {
  PARFUM: "Parfum",
  EXTRAIT_DE_PARFUM: "Extrait de Parfum",
  EAU_DE_PARFUM: "Eau de Parfum",
  ATTAR_OIL: "Attar Oil",
};

const PRODUCT_TYPE_TITLE_LABELS: Partial<Record<ProductType, string>> = {
  BODY_MIST: "Body Mist",
  HAIR_MIST: "Hair Mist",
};

/**
 * Google product taxonomy ids, checked against
 * https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt on
 * 2026-12-12:
 *   479 — Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne
 *   486 — Health & Beauty > Personal Care > Hair Care
 */
const PERFUME_AND_COLOGNE = "479";
const HAIR_CARE = "486";

const MAX_TITLE = 150;
const MAX_DESCRIPTION = 5000;
const MAX_ADDITIONAL_IMAGES = 10;

/**
 * "ONYX NIGHT" → "Onyx Night"; anything already in mixed case is left alone.
 *
 * Google flags all-caps titles as "excessive capitalisation". This touches the
 * feed title only: the page and its structured data keep the stored name.
 */
function readableCase(name: string): string {
  if (name !== name.toUpperCase() || name === name.toLowerCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_, lead: string, letter: string) => lead + letter.toUpperCase());
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

/**
 * A body or hair mist is named by its range, exactly as its page names it
 * ("ONYX NIGHT Body Mist"). Some mist rows also carry a stored concentration
 * that the site never prints; the feed does not print it either.
 */
function rangeLabel(product: MerchantSourceProduct): string | null {
  return product.productType ? (PRODUCT_TYPE_TITLE_LABELS[product.productType] ?? null) : null;
}

/** What kind of thing this is, in words — the middle of the title. */
function typeWords(product: MerchantSourceProduct): string | null {
  const range = rangeLabel(product);
  if (range) return range;
  if (product.concentration) return CONCENTRATION_LABELS[product.concentration];
  return product.format;
}

function title(product: MerchantSourceProduct): string {
  const name = readableCase(product.name);
  const kind = typeWords(product);
  const parts = [PRODUCT_BRAND, name];
  // "The Initiation Set" already says what it is; don't repeat a word it holds.
  if (kind && !name.toLowerCase().includes(kind.toLowerCase())) parts.push(kind);
  if (product.volumeMl !== null) parts.push(`${product.volumeMl} ml`);
  return clip(parts.join(" "), MAX_TITLE);
}

function googleCategory(product: MerchantSourceProduct): string {
  return product.productType === "HAIR_MIST" ? HAIR_CARE : PERFUME_AND_COLOGNE;
}

function details(product: MerchantSourceProduct): MerchantProductDetail[] {
  const out: MerchantProductDetail[] = [];
  const add = (name: string, value: string | null) => {
    if (value && value.trim().length > 0) {
      out.push({ section: "Fragrance", name, value: clip(value, 1000) });
    }
  };

  add("Product type", rangeLabel(product));
  add(
    "Concentration",
    product.concentration && !rangeLabel(product) ? CONCENTRATION_LABELS[product.concentration] : null,
  );
  add("Volume", product.volumeMl !== null ? `${product.volumeMl} ml` : null);
  add("Top notes", product.topNotes.join(", "));
  add("Heart notes", product.heartNotes.join(", "));
  add("Base notes", product.baseNotes.join(", "));
  add("Contents", product.includes.join("; "));
  return out;
}

/**
 * The product as Merchant Center sees it, or `null` when it cannot be listed
 * (no stored image, or no price) — the feed then leaves it out rather than
 * sending something Google would disapprove.
 */
export function toMerchantProduct(
  product: MerchantSourceProduct,
  terms: DeliveryTerms,
): MerchantProduct | null {
  const [imageLink, ...rest] = product.imageUrls;
  if (!imageLink || product.priceInCents <= 0) return null;

  const facts = offerFacts(product, terms);
  const path = productHref({ slug: product.slug, collectionKind: product.collectionKind });

  const start = product.promotionStartsAt;
  const end = facts.saleEndsAt ? new Date(facts.saleEndsAt).toISOString() : null;

  return {
    offerId: product.id,
    title: title(product),
    description: clip(product.description, MAX_DESCRIPTION),
    link: `${SITE_URL}${localizePath("en", path)}`,
    imageLink,
    additionalImageLinks: rest.slice(0, MAX_ADDITIONAL_IMAGES),
    availability: facts.inStock ? "in_stock" : "out_of_stock",
    price: { amountInCents: facts.listPriceInCents, currency: "EGP" },
    salePrice: facts.onSale ? { amountInCents: facts.priceInCents, currency: "EGP" } : null,
    salePriceEffectiveDate: facts.onSale && start && end ? { start, end } : null,
    brand: PRODUCT_BRAND,
    mpn: product.sku,
    identifierExists: true,
    condition: "new",
    productType: [product.categoryName, product.collectionName].filter(
      (part): part is string => part !== null && part.trim().length > 0,
    ),
    googleProductCategory: googleCategory(product),
    productDetails: details(product),
  };
}
