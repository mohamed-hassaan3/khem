import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ProductDetail from "@/src/components/product/ProductDetail";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { primaryImageOf } from "@/src/lib/product-images";
import {
  getCollectionBySlug,
  getRitualProductBySlug,
  getRitualProductSlugs,
} from "@/src/services/products";

/** ISR, 15 minutes — the same as `/perfume/[slug]`, and for the reason given there. */
export const revalidate = 900;

/**
 * Prerender every locale × product pair. Without it the `[slug]` segment would
 * force the route into dynamic rendering.
 */
export async function generateStaticParams() {
  const slugs = await getRitualProductSlugs();

  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

type RouteParams = { locale: string; slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [dict, product] = await Promise.all([
    getDictionary(activeLocale),
    getRitualProductBySlug(activeLocale, slug),
  ]);

  // An unknown slug renders the 404 below; its metadata falls back to the
  // section's rather than echoing the requested segment back into the page.
  if (!product) {
    return localeMetadata({
      locale: activeLocale,
      path: "/collections",
      title: dict.ritual.meta.title,
      description: dict.ritual.meta.description,
    });
  }

  /*
   * The range in the title (prompts/seo-ai-search.md, D4). A body mist and a
   * hair mist share their product name by design — "ONYX NIGHT" is both — so
   * the name alone gave two pages one title. The collection's own localized
   * name ("Body Mist", "بخّاخ الجسم") tells them apart. A failed read falls
   * back to the name alone.
   */
  const collection = await getCollectionBySlug(activeLocale, product.collectionSlug);
  const title = collection ? `${product.name} ${collection.name}` : product.name;
  const photo = primaryImageOf(product.images);

  return localeMetadata({
    locale: activeLocale,
    path: `/ritual/${product.slug}`,
    title,
    description: product.description,
    ogTitle: `${title} | KHEM`,
    ogDescription: product.description,
    // The bottle, not the house card, when the link is shared.
    ...(photo ? { image: { url: photo.url, alt: photo.alt || title } } : {}),
  });
}

/**
 * A body or hair mist, one product at a time — the same page as
 * `/perfume/[slug]`, section for section, through the shared `<ProductDetail>`
 * (prompts/ritual-pdp-perfume-parity.md). A mist carries its perfume's notes
 * and scent family, so it gets the pyramid, the story chapters and the bottle
 * in the bottom bar like any perfume.
 *
 * It stays a separate route rather than a branch inside the perfume page
 * because the two queries are scoped to different kinds on purpose:
 * `getRitualProductBySlug()` 404s a fragrance slug here exactly as
 * `getProductBySlug()` 404s a mist slug there.
 */
export default async function RitualPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { locale, slug } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // The segment is untrusted input: it is only ever matched against seeded
  // slugs, and an unknown value 404s rather than falling back to a product the
  // visitor did not ask for.
  const product = await getRitualProductBySlug(activeLocale, slug);
  if (!product) notFound();

  return <ProductDetail locale={activeLocale} product={product} kind="BODY" />;
}
