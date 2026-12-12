/**
 * {@link MerchantProduct}s → the RSS 2.0 document Merchant Center's scheduled
 * fetch downloads (`/feeds/google-merchant.xml`).
 *
 * Every value passes through {@link xml}: stored text is untrusted input, and an
 * unescaped `&` or `<` in a description would make the whole feed unparseable —
 * which Merchant Center answers by rejecting the fetch, not one item.
 *
 * Pure: no React, no server imports.
 */

import { SITE_URL } from "@/src/lib/i18n/metadata";
import { toMajorUnits } from "@/src/lib/merchant/offer";
import type { MerchantMoney, MerchantProduct } from "@/src/lib/merchant/product";

/** Escape for XML text and attribute content; drop characters XML 1.0 forbids. */
export function xml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function money(value: MerchantMoney): string {
  return `${toMajorUnits(value.amountInCents)} ${value.currency}`;
}

function tag(name: string, value: string): string {
  return `<g:${name}>${xml(value)}</g:${name}>`;
}

function item(product: MerchantProduct): string {
  const lines: string[] = [
    tag("id", product.offerId),
    tag("title", product.title),
    tag("description", product.description),
    tag("link", product.link),
    tag("image_link", product.imageLink),
    ...product.additionalImageLinks.map((url) => tag("additional_image_link", url)),
    tag("availability", product.availability),
    tag("price", money(product.price)),
  ];

  if (product.salePrice) lines.push(tag("sale_price", money(product.salePrice)));
  if (product.salePriceEffectiveDate) {
    const { start, end } = product.salePriceEffectiveDate;
    lines.push(tag("sale_price_effective_date", `${start}/${end}`));
  }

  lines.push(
    tag("brand", product.brand),
    tag("mpn", product.mpn),
    tag("identifier_exists", product.identifierExists ? "yes" : "no"),
    tag("condition", product.condition),
    tag("google_product_category", product.googleProductCategory),
  );

  if (product.productType.length > 0) {
    lines.push(tag("product_type", product.productType.join(" > ")));
  }

  for (const detail of product.productDetails) {
    lines.push(
      `<g:product_detail>${tag("section_name", detail.section)}${tag("attribute_name", detail.name)}${tag("attribute_value", detail.value)}</g:product_detail>`,
    );
  }

  return `<item>\n      ${lines.join("\n      ")}\n    </item>`;
}

export function merchantFeedXml(products: readonly MerchantProduct[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "  <channel>",
    "    <title>KHEM Perfumes</title>",
    `    <link>${xml(`${SITE_URL}/`)}</link>`,
    "    <description>KHEM Perfumes — product feed for Google Merchant Center (Egypt, EGP).</description>",
    ...products.map((product) => `    ${item(product)}`),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
