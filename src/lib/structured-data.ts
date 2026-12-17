/**
 * Schema.org structured data for KHEM.
 *
 * One module builds every JSON-LD graph on the site, so the entity KHEM
 * presents to a search engine is assembled in a single place rather than
 * re-described, slightly differently, on each route. That consistency is the
 * whole mechanism: a crawler decides that `/perfume/eva`, `/journal/…` and the
 * home page belong to one brand because they keep naming the same `@id`, not
 * because the word "KHEM" appears on all three.
 *
 * ## Rules this module keeps
 *
 * 1. **Nothing is invented.** Every value comes from a stored row, a shipped
 *    constant, or the request. Schema.org rewards accuracy and penalises
 *    fabrication — an `aggregateRating` nobody earned, an `Offer` at a price
 *    the page does not show, a `sameAs` pointing at a profile the house does
 *    not run. Where a fact is unavailable the property is **omitted**, never
 *    guessed: an absent property is neutral, a wrong one is a manual action.
 * 2. **It describes only what the visitor can see.** The structured data on a
 *    product page states the price, availability and description that page
 *    renders. If those disagree, the markup is wrong by definition.
 * 3. **Stable `@id`s.** `Organization` and `WebSite` are declared once, at the
 *    root, and referenced by `@id` everywhere else. That is what lets a crawler
 *    resolve "the brand of this perfume" to "the organisation behind this site"
 *    instead of inferring two unrelated entities with the same name.
 * 4. **Every graph is serialised by `jsonLdHtml()`** — see `src/lib/json-ld.ts`.
 *    `JSON.stringify` alone does not escape `<` and would let stored text break
 *    out of the `<script>` element.
 *
 * ## Why `@graph` rather than several script tags
 *
 * A single `application/ld+json` block holding a `@graph` array lets the
 * entities cross-reference each other by `@id` within one document, which is
 * how `BreadcrumbList` → `WebPage` → `Product` → `Brand` becomes one connected
 * description instead of four disconnected ones.
 */

import "server-only";

import { SITE_URL } from "./i18n/metadata";
import { localizePath, type Locale } from "./i18n/config";
import type { DeliveryTerms } from "./cart";
import { offerFacts, toMajorUnits } from "./merchant/offer";
import {
  CHANGE_OF_MIND_RETURN_SHIPPING_IN_CENTS,
  DELIVERY_MAX_DAYS,
  RETURN_POLICY_PATH,
  RETURN_WINDOW_DAYS,
  SELLING_COUNTRY,
  isFinalSale,
} from "./merchant/policy";
import { PRODUCT_BRAND } from "./merchant/product";
import { productHref } from "./routes";
import type { CollectionKind } from "@/src/types/catalog";
import type { ProductPromotion } from "@/src/types/marketing";

/**
 * Stable identifiers for the two entities that exist site-wide.
 *
 * Fragment `@id`s on the site's own origin, which is the convention Google
 * documents: the identifier is a URL that resolves to the page describing the
 * thing, disambiguated by fragment.
 */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const RETURN_POLICY_ID = `${SITE_URL}/#return-policy`;

/**
 * The other names the house is known by — the Latin short form printed on the
 * bottles and the Arabic name the `/ar` titles use. Stated on both
 * `Organization` and `WebSite` so a search engine attaches "KHEM" and
 * "عطور كيم" to khemperfumes.com rather than to a similarly named shop
 * (prompts/google-merchant-feed.md, D13).
 */
const ALTERNATE_NAMES = ["KHEM", "عطور كيم"];

/** As published on `/terms-conditions` ("Who You Are Buying From"). */
const LEGAL_NAME = "KHEM Fragrance House";

/**
 * The brand mark (512×598), not the 1200×652 social-sharing banner: Google
 * shows an Organization logo small and square-ish, where a wide banner reads as
 * a smudge.
 */
const LOGO_URL = `${SITE_URL}/logo/logo-transparent.webp`;

/**
 * The house's standard return policy, in full (prompts/google-merchant-feed.md,
 * D9) — every term from `src/lib/merchant/policy.ts`, stated by the published
 * Returns & Exchanges page and the owner.
 *
 * Declared on the `Organization`, which is the only place Google reads the
 * split between a change-of-mind return (the customer pays EGP 80 return
 * shipping) and a defective or wrong item (free). Each `Offer` also carries
 * the per-product subset — see {@link offerReturnPolicy}.
 */
function organizationReturnPolicy() {
  return {
    "@type": "MerchantReturnPolicy",
    "@id": RETURN_POLICY_ID,
    applicableCountry: SELLING_COUNTRY,
    returnPolicyCountry: SELLING_COUNTRY,
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: RETURN_WINDOW_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
    customerRemorseReturnFees: "https://schema.org/ReturnShippingFees",
    customerRemorseReturnShippingFeesAmount: {
      "@type": "MonetaryAmount",
      value: Number(toMajorUnits(CHANGE_OF_MIND_RETURN_SHIPPING_IN_CENTS)),
      currency: "EGP",
    },
    itemDefectReturnFees: "https://schema.org/FreeReturn",
    refundType: "https://schema.org/FullRefund",
    // English, like every other fact on the shared `Organization` @id.
    merchantReturnLink: `${SITE_URL}${localizePath("en", RETURN_POLICY_PATH)}`,
  };
}

/** The house, as one sentence. Mirrors the brand line the site itself uses. */
export const ORGANIZATION_DESCRIPTION =
  "KHEM is a luxury Egyptian fragrance house — Essence of Heritage — composing " +
  "perfumes that draw on five millennia of Egyptian perfumery.";

export interface SocialLink {
  url: string;
}

/**
 * The house's contact facts, exactly as the site prints them
 * (`prompts/seo-ai-search.md`, D3).
 *
 * Every absent field is **omitted** from the markup. Deliberately absent, as
 * confirmed by the owner on 2026-12-12:
 *
 * - `telephone` — the house publishes no number; a placeholder would be the
 *   invented fact rule 1 forbids.
 * - `address` — the New Cairo flagship is "Opening Soon" (`/stockists`), so
 *   there is no place to visit yet. When it opens, describe it as its own
 *   `Store` entity (street address from the stockist row, and the boutique's
 *   hours — 10:00–24:00 per the owner — as `openingHoursSpecification`, once
 *   `/stockists` shows them), not as an address on the brand.
 *
 * Online shopping is always open; schema.org has nothing to say about that.
 */
export interface OrganizationContact {
  /** The concierge address `/contact` links to — `"BoutiqueSetting"."conciergeEmail"`. */
  email?: string;
}

/**
 * `Organization` and `WebSite`, for the root layout.
 *
 * Emitted on every page. That is deliberate and is not duplicate content: the
 * `@id`s are identical everywhere, so a crawler merges the statements into one
 * entity rather than counting them twice, and any page can then be the one it
 * happens to crawl first.
 *
 * `sameAs` is passed in from `"SocialProfile"` rather than hard-coded, because
 * §19.5.7 of the audit brief is explicit that social profiles must not be
 * invented — the house's real accounts are rows, and if a row is removed the
 * claim disappears with it.
 */
export function organizationGraph(
  socials: readonly SocialLink[],
  contact: OrganizationContact = {},
) {
  const sameAs = socials.map((s) => s.url).filter((url) => url.length > 0);
  const email = contact.email?.trim() ?? "";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "KHEM Perfumes",
        alternateName: ALTERNATE_NAMES,
        legalName: LEGAL_NAME,
        url: `${SITE_URL}/`,
        description: ORGANIZATION_DESCRIPTION,
        logo: {
          "@type": "ImageObject",
          url: LOGO_URL,
        },
        hasMerchantReturnPolicy: organizationReturnPolicy(),
        // Only when the house actually publishes the profile.
        ...(sameAs.length > 0 ? { sameAs } : {}),
        ...(email.length > 0
          ? {
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer service",
                email,
              },
            }
          : {}),
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: "KHEM Perfumes",
        alternateName: ALTERNATE_NAMES,
        description: ORGANIZATION_DESCRIPTION,
        inLanguage: ["en", "ar"],
        publisher: { "@id": ORGANIZATION_ID },
        /*
         * The site search, declared so a search engine may offer it directly.
         *
         * Points at the real `/search` route with the real query parameter —
         * `src/app/[locale]/search/page.tsx` reads `q`. A `SearchAction` naming
         * a parameter the site does not honour is worse than none: it produces
         * a search box that returns an empty page.
         */
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/** One crumb: a label and the app path it points at. */
export interface Crumb {
  name: string;
  /** Locale-agnostic app path, e.g. `/collections/signature`. */
  path: string;
}

/**
 * `BreadcrumbList`, built from the trail a page already renders.
 *
 * Takes the crumbs the page displays rather than deriving them from the URL, so
 * the markup and the visible trail cannot drift — Google requires that a
 * breadcrumb reflect what the reader can see.
 */
function breadcrumbList(locale: Locale, crumbs: readonly Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${SITE_URL}${localizePath(locale, crumb.path)}`,
    })),
  };
}

/** What `productGraph` needs. A subset of `Product`, named rather than imported
 *  wholesale so it is obvious which fields reach the markup. */
export interface ProductForMarkup {
  name: string;
  slug: string;
  description: string;
  sku: string;
  /** The list price — `"Product"."priceInCents"`. */
  priceInCents: number;
  /** The running campaign, as the buy block prices it — or `null`. */
  promotion: ProductPromotion | null;
  /** Online stock. Drives `availability`, nothing else. */
  inventory: number;
  images: readonly { url: string; alt: string }[];
  volumeMl: number | null;
  /**
   * The pyramid, as the page shows it. Stated as `additionalProperty` with the
   * same names the Merchant feed uses in `product_detail` ("Top notes" …,
   * `src/lib/merchant/product.ts`), so a crawler reading either finds one set
   * of facts. Optional: a set or an object without notes simply has none.
   */
  topNotes?: readonly string[];
  heartNotes?: readonly string[];
  baseNotes?: readonly string[];
}

/** One published comment, shown on the page, that may stand as a `Review`. */
export interface ReviewForMarkup {
  authorName: string;
  rating: number;
  body: string;
  /** ISO timestamp. */
  createdAt: string;
}

/** How many individual reviews the markup names — the newest, all on the page. */
const MAX_MARKUP_REVIEWS = 10;

/**
 * The per-product return policy for an `Offer` (prompts/google-merchant-feed.md,
 * D9).
 *
 * Google reads only a subset of `MerchantReturnPolicy` at offer level and lets
 * it override the organisation's, so this states the case every buyer can rely
 * on — a change-of-mind return within the window, EGP 80 return shipping — and
 * leaves the "defective items return free" refinement to
 * {@link organizationReturnPolicy}. A discovery set is final sale.
 */
function offerReturnPolicy(locale: Locale, kind: CollectionKind) {
  const merchantReturnLink = `${SITE_URL}${localizePath(locale, RETURN_POLICY_PATH)}`;

  if (isFinalSale(kind)) {
    return {
      "@type": "MerchantReturnPolicy",
      applicableCountry: SELLING_COUNTRY,
      returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
      merchantReturnLink,
    };
  }

  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: SELLING_COUNTRY,
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: RETURN_WINDOW_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/ReturnShippingFees",
    returnShippingFeesAmount: {
      "@type": "MonetaryAmount",
      value: Number(toMajorUnits(CHANGE_OF_MIND_RETURN_SHIPPING_IN_CENTS)),
      currency: "EGP",
    },
    merchantReturnLink,
  };
}

/**
 * `Product` + `Offer` + `Brand`, plus the breadcrumb trail above it.
 *
 * ## One source for price, stock and shipping
 *
 * Every figure in the `Offer` comes from `offerFacts()`
 * (`src/lib/merchant/offer.ts`) — the function the Google Merchant Center feed
 * reads too. Google refreshes price and stock between feed fetches by crawling
 * this markup and disapproves a product when the two disagree, so neither is
 * allowed a calculation of its own (prompts/google-merchant-feed.md, D5).
 *
 * ## On price and currency
 *
 * Piastres, divided by 100, stated as `EGP`. `price` is what the buy block
 * charges today: the promoted figure while a campaign runs, with the list price
 * beside it as a `StrikethroughPrice` and `priceValidUntil` set to the
 * campaign's real end. Without a campaign there is no `priceValidUntil` — the
 * house publishes no expiry for its prices and inventing one would make the
 * offer look lapsed the day it passed.
 *
 * ⚠ The six display currencies the storefront can render are a presentation
 * transform and must never reach this function. A converted figure in
 * structured data would be a price the checkout will not honour.
 *
 * ## Shipping and returns
 *
 * `shippingDetails` states the stored delivery terms for a one-unit order —
 * free at or above the minimum, the fee below it — and the stated delivery
 * window; `hasMerchantReturnPolicy` is {@link offerReturnPolicy}. Both are the
 * same on `/en` and `/ar`.
 *
 * ## On ratings and reviews
 *
 * `aggregateRating` is emitted **only** when the page shows the rating summary,
 * from the very same numbers (`prompts/seo-ai-search.md`, D2). `review` names
 * at most the ten newest published comments that carry a rating, a written
 * comment **and** a real author name — signed-in customers. Every one of them
 * is server-rendered in the thread below the buy block, so the markup names no
 * review the reader cannot see. A guest's rating counts in the summary (it is
 * shown) but is not a `Review`: "Guest" is not a name.
 */
export function productGraph({
  locale,
  product,
  crumbs,
  collectionKind,
  delivery,
  rating,
  reviews = [],
}: {
  locale: Locale;
  product: ProductForMarkup;
  /** The visible trail, ending at this product. */
  crumbs: readonly Crumb[];
  /**
   * What the product's collection sells. Decides the URL — through
   * `productHref()`, the function every link to the page is built from — and
   * whether the product is final sale.
   */
  collectionKind: CollectionKind;
  /** The stored online delivery terms (`getDeliveryTerms("ONLINE")`). */
  delivery: DeliveryTerms;
  /**
   * The rating summary the page renders, from `getProductRatingSummary()`.
   * Omitted or `count: 0` → no `aggregateRating`.
   */
  rating?: { average: number; count: number };
  /** Published comments, newest first, as `<ProductComments>` renders them. */
  reviews?: readonly ReviewForMarkup[];
}) {
  const path = productHref({ slug: product.slug, collectionKind });
  const url = `${SITE_URL}${localizePath(locale, path)}`;
  const images = product.images.map((image) => image.url).filter(Boolean);
  const facts = offerFacts(product, delivery);

  /*
   * Volume only when the object is genuinely measured in millilitres — a gift
   * box or a decorative piece is not. The notes are what an assistant quotes
   * when asked "an incense perfume for winter"; they match the feed exactly.
   */
  const properties: Record<string, unknown>[] = [];
  if (product.volumeMl !== null) {
    properties.push({
      "@type": "PropertyValue",
      name: "Volume",
      value: product.volumeMl,
      unitCode: "MLT",
    });
  }
  for (const [name, notes] of [
    ["Top notes", product.topNotes],
    ["Heart notes", product.heartNotes],
    ["Base notes", product.baseNotes],
  ] as const) {
    if (notes && notes.length > 0) {
      properties.push({ "@type": "PropertyValue", name, value: notes.join(", ") });
    }
  }

  const namedReviews = reviews
    .filter(
      (review) =>
        review.authorName.trim().length > 0 &&
        review.body.trim().length > 0 &&
        Number.isInteger(review.rating) &&
        review.rating >= 1 &&
        review.rating <= 5,
    )
    .slice(0, MAX_MARKUP_REVIEWS);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: product.name,
        description: product.description,
        sku: product.sku,
        // KHEM makes what it sells, so its SKU is the manufacturer part number.
        // No GTIN: the products carry no registered barcodes (owner, 2026-12-12).
        mpn: product.sku,
        url,
        ...(images.length > 0 ? { image: images } : {}),
        // Inline rather than an `@id` reference: the `Organization` node lives
        // in the layout's script block, and a brand that only resolves across
        // blocks is a brand a parser may not resolve at all.
        brand: { "@type": "Brand", name: PRODUCT_BRAND },
        // Only when the object is genuinely measured in millilitres — a gift
        // box or a decorative piece is not.
        ...(product.volumeMl !== null ? { size: `${product.volumeMl} ml` } : {}),
        ...(properties.length > 0 ? { additionalProperty: properties } : {}),
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "EGP",
          price: toMajorUnits(facts.priceInCents),
          ...(facts.onSale
            ? {
                priceSpecification: {
                  "@type": "UnitPriceSpecification",
                  priceType: "https://schema.org/StrikethroughPrice",
                  price: toMajorUnits(facts.listPriceInCents),
                  priceCurrency: "EGP",
                },
                ...(facts.saleEndsAt
                  ? { priceValidUntil: facts.saleEndsAt.slice(0, 10) }
                  : {}),
              }
            : {}),
          availability: facts.inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": ORGANIZATION_ID },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              value: Number(toMajorUnits(facts.shippingInCents)),
              currency: "EGP",
            },
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: SELLING_COUNTRY,
            },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              transitTime: {
                "@type": "QuantitativeValue",
                minValue: 1,
                maxValue: DELIVERY_MAX_DAYS,
                unitCode: "DAY",
              },
            },
          },
          hasMerchantReturnPolicy: offerReturnPolicy(locale, collectionKind),
        },
        ...(rating && rating.count > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                // One decimal, as `formatRating()` prints it beside the stars.
                ratingValue: Number(rating.average.toFixed(1)),
                ratingCount: rating.count,
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
        ...(namedReviews.length > 0
          ? {
              review: namedReviews.map((review) => ({
                "@type": "Review",
                author: { "@type": "Person", name: review.authorName.trim().slice(0, 99) },
                datePublished: review.createdAt.slice(0, 10),
                reviewBody: review.body.trim(),
                reviewRating: {
                  "@type": "Rating",
                  ratingValue: review.rating,
                  bestRating: 5,
                  worstRating: 1,
                },
              })),
            }
          : {}),
      },
      breadcrumbList(locale, crumbs),
    ],
  };
}

/**
 * `CollectionPage` for a collection or category listing, plus a
 * `BreadcrumbList` only when the page renders a visible trail.
 *
 * `name` and `description` are what the page prints as its h1 and lede, and
 * `path` is the page's **canonical** — a collection represented by its
 * category (`getCollectionShelf()`) describes the category's address.
 *
 * `CollectionPage` rather than `ItemList`: the page *is* a described collection
 * with a name and an editorial description, and the products on it are already
 * described in full on their own pages. Restating each product here would
 * duplicate those entities under different `@id`s, which is the "duplicate or
 * conflicting entities" the brief warns about.
 */
export function collectionGraph({
  locale,
  name,
  description,
  path,
  crumbs = [],
}: {
  locale: Locale;
  name: string;
  description: string;
  path: string;
  /** The visible trail. The collection pages render none today, so none is passed. */
  crumbs?: readonly Crumb[];
}) {
  const url = `${SITE_URL}${localizePath(locale, path)}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name,
        description,
        isPartOf: { "@id": WEBSITE_ID },
        publisher: { "@id": ORGANIZATION_ID },
      },
      ...(crumbs.length > 0 ? [breadcrumbList(locale, crumbs)] : []),
    ],
  };
}
