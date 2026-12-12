/**
 * The Merchant Center feed and the product structured data
 * (prompts/google-merchant-feed.md).
 *
 * Run: npx tsx --conditions=react-server --test scripts/merchant-feed.test.ts
 * (`react-server` because `structured-data.ts` imports `server-only`.)
 *
 * The invariant that matters most is the parity tests: the feed and the page
 * markup state the same price, sale price and availability for the same
 * product, because Google disapproves a product when they disagree.
 */

import assert from "node:assert/strict";
import test from "node:test";

import type { DeliveryTerms } from "../src/lib/cart";
import { offerFacts, toMajorUnits } from "../src/lib/merchant/offer";
import { toMerchantProduct, type MerchantSourceProduct } from "../src/lib/merchant/product";
import { merchantFeedXml, xml } from "../src/lib/merchant/rss";
import { isGoogleCrawler } from "../src/lib/currency";
import { organizationGraph, productGraph } from "../src/lib/structured-data";
import type { ProductPromotion } from "../src/types/marketing";

const TERMS: DeliveryTerms = { feeInCents: 5_000, freeThresholdInCents: 100_000 };

const PROMO: ProductPromotion = {
  promotionId: "p1",
  label: "Winter",
  kind: "PERCENTAGE",
  priceInCents: 117_600,
  listPriceInCents: 147_000,
  percentOff: 20,
  endsAt: "2026-12-31T22:00:00+00:00",
};

function source(overrides: Partial<MerchantSourceProduct> = {}): MerchantSourceProduct {
  return {
    id: "kyphi",
    name: "Kyphi",
    slug: "kyphi",
    description: "Black iris & incense <smoke>.",
    sku: "KHEM-NOI-KYP-100",
    priceInCents: 288_000,
    inventory: 4,
    volumeMl: 100,
    concentration: "EAU_DE_PARFUM",
    format: null,
    productType: "PERFUME",
    includes: [],
    topNotes: ["Black Iris"],
    heartNotes: ["Rose"],
    baseNotes: ["Burnt Wood"],
    collectionKind: "FRAGRANCE",
    collectionName: "Noir",
    categoryName: "Fragrances",
    imageUrls: ["https://res.cloudinary.com/a.png", "https://res.cloudinary.com/b.jpg"],
    promotion: null,
    promotionStartsAt: null,
    ...overrides,
  };
}

// ── offerFacts ────────────────────────────────────────────────

test("offerFacts: list price, in stock, free delivery at or above the minimum", () => {
  const facts = offerFacts({ priceInCents: 100_000, promotion: null, inventory: 1 }, TERMS);
  assert.equal(facts.priceInCents, 100_000);
  assert.equal(facts.onSale, false);
  assert.equal(facts.inStock, true);
  assert.equal(facts.shippingInCents, 0, "exactly the minimum ships free, as the checkout does");
});

test("offerFacts: below the minimum pays the fee; zero stock is out of stock", () => {
  const facts = offerFacts({ priceInCents: 84_000, promotion: null, inventory: 0 }, TERMS);
  assert.equal(facts.shippingInCents, 5_000);
  assert.equal(facts.inStock, false);
});

test("offerFacts: a promotion prices the unit and keeps the list price", () => {
  const facts = offerFacts({ priceInCents: 147_000, promotion: PROMO, inventory: 2 }, TERMS);
  assert.equal(facts.priceInCents, 117_600);
  assert.equal(facts.listPriceInCents, 147_000);
  assert.equal(facts.onSale, true);
  assert.equal(facts.saleEndsAt, PROMO.endsAt);
});

test("toMajorUnits", () => {
  assert.equal(toMajorUnits(147_000), "1470.00");
  assert.equal(toMajorUnits(8_000), "80.00");
});

// ── toMerchantProduct ────────────────────────────────────────

test("feed item: title, link, identifiers, category, details", () => {
  const item = toMerchantProduct(source(), TERMS);
  assert.ok(item);
  assert.equal(item.title, "KHEM Kyphi Eau de Parfum 100 ml");
  assert.equal(item.link, "https://khemperfumes.com/perfume/kyphi");
  assert.equal(item.offerId, "kyphi");
  assert.equal(item.brand, "KHEM");
  assert.equal(item.mpn, "KHEM-NOI-KYP-100");
  assert.equal(item.condition, "new");
  assert.equal(item.availability, "in_stock");
  assert.deepEqual(item.price, { amountInCents: 288_000, currency: "EGP" });
  assert.equal(item.salePrice, null);
  assert.equal(item.imageLink, "https://res.cloudinary.com/a.png");
  assert.deepEqual(item.additionalImageLinks, ["https://res.cloudinary.com/b.jpg"]);
  assert.equal(item.googleProductCategory, "479");
  assert.deepEqual(item.productType, ["Fragrances", "Noir"]);
  assert.ok(item.productDetails.some((d) => d.name === "Top notes" && d.value === "Black Iris"));
});

test("feed item: an all-caps name is title-cased in the feed only", () => {
  const item = toMerchantProduct(
    source({
      name: "ONYX NIGHT",
      slug: "onyx-night-body-mist",
      concentration: null,
      productType: "BODY_MIST",
      collectionKind: "BODY",
    }),
    TERMS,
  );
  assert.equal(item?.title, "KHEM Onyx Night Body Mist 100 ml");
  assert.equal(item?.link, "https://khemperfumes.com/ritual/onyx-night-body-mist");
});

test("feed item: a mist is named by its range; its Parfum concentration is a detail", () => {
  const item = toMerchantProduct(
    source({ name: "ONYX NIGHT", concentration: "PARFUM", productType: "BODY_MIST", collectionKind: "BODY" }),
    TERMS,
  );
  assert.equal(item?.title, "KHEM Onyx Night Body Mist 100 ml");
  assert.ok(item?.productDetails.some((d) => d.name === "Concentration" && d.value === "Parfum"));
  assert.ok(item?.productDetails.some((d) => d.name === "Product type" && d.value === "Body Mist"));
});

test("feed item: a hair mist is Hair Care", () => {
  const item = toMerchantProduct(
    source({ concentration: null, productType: "HAIR_MIST", collectionKind: "BODY" }),
    TERMS,
  );
  assert.equal(item?.googleProductCategory, "486");
});

test("feed item: a set names itself without repeating a word, and links to /set", () => {
  const item = toMerchantProduct(
    source({
      name: "The Initiation Set",
      slug: "initiation-set",
      concentration: null,
      productType: "BOX",
      format: "5 × 3 ml Vials",
      volumeMl: null,
      collectionKind: "DISCOVERY",
    }),
    TERMS,
  );
  assert.equal(item?.title, "KHEM The Initiation Set 5 × 3 ml Vials");
  assert.equal(item?.link, "https://khemperfumes.com/set/initiation-set");
});

test("feed item: no stored image or no price → not listed", () => {
  assert.equal(toMerchantProduct(source({ imageUrls: [] }), TERMS), null);
  assert.equal(toMerchantProduct(source({ priceInCents: 0 }), TERMS), null);
});

test("feed item: sale price and its window", () => {
  const item = toMerchantProduct(
    source({ priceInCents: 147_000, promotion: PROMO, promotionStartsAt: "2026-12-01T00:00:00.000Z" }),
    TERMS,
  );
  assert.deepEqual(item?.price, { amountInCents: 147_000, currency: "EGP" });
  assert.deepEqual(item?.salePrice, { amountInCents: 117_600, currency: "EGP" });
  assert.deepEqual(item?.salePriceEffectiveDate, {
    start: "2026-12-01T00:00:00.000Z",
    end: "2026-12-31T22:00:00.000Z",
  });
});

test("feed item: an open-start sale has a sale price but no window", () => {
  const item = toMerchantProduct(source({ priceInCents: 147_000, promotion: PROMO }), TERMS);
  assert.ok(item?.salePrice);
  assert.equal(item?.salePriceEffectiveDate, null);
});

// ── XML ──────────────────────────────────────────────────────

test("xml escapes markup and drops forbidden control characters", () => {
  assert.equal(xml(`a & b <c> "d" 'e'\u0001`), "a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;");
});

test("feed document: stored text cannot break the XML", () => {
  const item = toMerchantProduct(source(), TERMS);
  assert.ok(item);
  const doc = merchantFeedXml([item]);
  assert.ok(doc.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(doc.includes("<g:description>Black iris &amp; incense &lt;smoke&gt;.</g:description>"));
  assert.ok(doc.includes("<g:price>2880.00 EGP</g:price>"));
  assert.ok(doc.includes("<g:identifier_exists>yes</g:identifier_exists>"));
  assert.ok(!doc.includes("<smoke>"));
});

// ── Parity: feed ↔ page markup ───────────────────────────────

type Offer = {
  price: string;
  priceCurrency: string;
  availability: string;
  priceSpecification?: { priceType: string; price: string };
  priceValidUntil?: string;
  shippingDetails: { shippingRate: { value: number } };
  hasMerchantReturnPolicy: Record<string, unknown>;
};
type ProductNode = { offers: Offer; brand: unknown; mpn: string; review?: unknown[] };

function markupFor(product: MerchantSourceProduct, locale: "en" | "ar" = "en") {
  const graph = productGraph({
    locale,
    product: {
      name: product.name,
      slug: product.slug,
      description: product.description,
      sku: product.sku,
      priceInCents: product.priceInCents,
      promotion: product.promotion,
      inventory: product.inventory,
      images: product.imageUrls.map((url) => ({ url, alt: "" })),
      volumeMl: product.volumeMl,
    },
    crumbs: [],
    collectionKind: product.collectionKind,
    delivery: TERMS,
  });
  return graph["@graph"][0] as unknown as ProductNode;
}

for (const [label, product] of [
  ["full price", source()],
  ["on sale", source({ priceInCents: 147_000, promotion: PROMO, promotionStartsAt: "2026-12-01T00:00:00Z" })],
  ["sold out", source({ inventory: 0 })],
] as const) {
  test(`parity (${label}): the feed and the page state the same offer`, () => {
    const item = toMerchantProduct(product, TERMS);
    assert.ok(item);
    const offer = markupFor(product).offers;

    const charged = item.salePrice ?? item.price;
    assert.equal(offer.price, toMajorUnits(charged.amountInCents));
    assert.equal(offer.priceCurrency, "EGP");
    assert.equal(
      offer.availability,
      item.availability === "in_stock" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    );
    if (item.salePrice) {
      assert.equal(offer.priceSpecification?.priceType, "https://schema.org/StrikethroughPrice");
      assert.equal(offer.priceSpecification?.price, toMajorUnits(item.price.amountInCents));
      assert.equal(offer.priceValidUntil, "2026-12-31");
    } else {
      assert.equal(offer.priceSpecification, undefined);
      assert.equal(offer.priceValidUntil, undefined);
    }
    assert.equal(markupFor(product).mpn, item.mpn);
  });
}

test("parity: /ar states the same offer, shipping and returns as /en", () => {
  const product = source({ priceInCents: 84_000 });
  const en = markupFor(product, "en").offers;
  const ar = markupFor(product, "ar").offers;
  assert.equal(ar.price, en.price);
  assert.equal(ar.availability, en.availability);
  assert.deepEqual(ar.shippingDetails, en.shippingDetails);
  assert.equal(ar.hasMerchantReturnPolicy.merchantReturnDays, en.hasMerchantReturnPolicy.merchantReturnDays);
  assert.equal(ar.hasMerchantReturnPolicy.merchantReturnLink, "https://khemperfumes.com/ar/return-exchange");
});

// ── Markup details ───────────────────────────────────────────

test("markup: shipping follows the stored terms", () => {
  assert.equal(markupFor(source({ priceInCents: 84_000 })).offers.shippingDetails.shippingRate.value, 50);
  assert.equal(markupFor(source({ priceInCents: 147_000 })).offers.shippingDetails.shippingRate.value, 0);
});

test("markup: returns — 14 days, EGP 80 return shipping; discovery sets final sale", () => {
  const policy = markupFor(source()).offers.hasMerchantReturnPolicy;
  assert.equal(policy.merchantReturnDays, 14);
  assert.equal(policy.returnFees, "https://schema.org/ReturnShippingFees");
  assert.deepEqual(policy.returnShippingFeesAmount, { "@type": "MonetaryAmount", value: 80, currency: "EGP" });

  const set = markupFor(source({ collectionKind: "DISCOVERY", slug: "initiation-set" })).offers
    .hasMerchantReturnPolicy;
  assert.equal(set.returnPolicyCategory, "https://schema.org/MerchantReturnNotPermitted");
  assert.equal(set.merchantReturnDays, undefined);

  const gift = markupFor(source({ collectionKind: "GIFT" })).offers.hasMerchantReturnPolicy;
  assert.equal(gift.returnPolicyCategory, "https://schema.org/MerchantReturnFiniteReturnWindow");
});

test("markup: brand is inline", () => {
  assert.deepEqual(markupFor(source()).brand, { "@type": "Brand", name: "KHEM" });
});

test("markup: only named, written, rated comments become reviews — at most ten", () => {
  const base = { rating: 5, body: "Beautiful", createdAt: "2026-12-01T10:00:00Z" };
  const reviews = [
    { ...base, authorName: "Mona A." },
    { ...base, authorName: "   " },
    { ...base, authorName: "Omar", body: "" },
    ...Array.from({ length: 12 }, (_, i) => ({ ...base, authorName: `Customer ${i}` })),
  ];
  const graph = productGraph({
    locale: "en",
    product: {
      name: "Kyphi",
      slug: "kyphi",
      description: "",
      sku: "S",
      priceInCents: 1,
      promotion: null,
      inventory: 1,
      images: [],
      volumeMl: null,
    },
    crumbs: [],
    collectionKind: "FRAGRANCE",
    delivery: TERMS,
    reviews,
  });
  const node = graph["@graph"][0] as unknown as ProductNode;
  const named = node.review as { author: { name: string }; datePublished: string }[];
  assert.equal(named.length, 10);
  assert.equal(named[0].author.name, "Mona A.");
  assert.equal(named[0].datePublished, "2026-12-01");
  assert.ok(named.every((r) => r.author.name.trim().length > 0));
});

test("organization: brand names, mark logo, the full return policy", () => {
  const org = organizationGraph([])["@graph"][0] as Record<string, unknown>;
  assert.deepEqual(org.alternateName, ["KHEM", "عطور كيم"]);
  assert.equal(org.legalName, "KHEM Fragrance House");
  assert.deepEqual(org.logo, {
    "@type": "ImageObject",
    url: "https://khemperfumes.com/logo/logo-transparent.webp",
  });
  const policy = org.hasMerchantReturnPolicy as Record<string, unknown>;
  assert.equal(policy.customerRemorseReturnFees, "https://schema.org/ReturnShippingFees");
  assert.equal(policy.itemDefectReturnFees, "https://schema.org/FreeReturn");
  assert.equal(policy.merchantReturnDays, 14);
});

// ── Crawler currency ─────────────────────────────────────────

test("isGoogleCrawler", () => {
  assert.equal(
    isGoogleCrawler("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"),
    true,
  );
  assert.equal(isGoogleCrawler("Mozilla/5.0 (X11; Linux x86_64) Storebot-Google/1.0"), true);
  assert.equal(isGoogleCrawler("Mozilla/5.0 Google-InspectionTool/1.0"), true);
  assert.equal(isGoogleCrawler("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1"), false);
  assert.equal(isGoogleCrawler(null), false);
});
