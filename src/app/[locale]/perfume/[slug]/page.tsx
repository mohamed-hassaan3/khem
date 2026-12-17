import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ProductDetail from "@/src/components/product/ProductDetail";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { primaryImageOf } from "@/src/lib/product-images";
import { getProductBySlug, getProductSlugs } from "@/src/services/products";

/**
 * ISR, 15 minutes — a backstop, not the freshness mechanism.
 *
 * `src/lib/admin/revalidate.ts` re-renders this page on the catalog write that
 * changes it, `src/actions/checkout.ts` re-renders it when a sale moves the
 * stock, and `src/actions/comments.ts` when a visitor writes on it. The window
 * only has to catch what none of those announce.
 *
 * The window was five minutes. At this site's traffic a page is requested far less often
 * than that, so nearly every request landed past the window and paid for a
 * regeneration: ISR writes tracked page views one-for-one and ran over the
 * Vercel allowance (`prompts/vercel-usage-reduction.md`), so it became an hour.
 * On the VPS a regeneration is one render with no bill attached, and fifteen
 * minutes bounds how long an edit made outside the admin (SQL Editor, a
 * migration) can stay unseen. See `prompts/seo-sitemap.md`.
 */
export const revalidate = 900;

/**
 * Prerender every locale × product pair. Without it the `[slug]` segment would
 * force the route into dynamic rendering.
 */
export async function generateStaticParams() {
  const slugs = await getProductSlugs();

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
    getProductBySlug(activeLocale, slug),
  ]);

  // An unknown slug renders the 404 below; its metadata falls back to the
  // catalog's rather than echoing the requested segment back into the page.
  if (!product) {
    return localeMetadata({
      locale: activeLocale,
      path: "/collections",
      title: dict.collections.meta.title,
      description: dict.collections.meta.description,
    });
  }

  /*
   * What the bottle is, in the title (launch audit, A1): "Kyphi Eau de Parfum
   * 100 ml" matches what people type into Google and what the Merchant feed
   * calls the same product. The layout's template adds " | KHEM Perfumes".
   */
  const kind = product.concentration ? dict.product.concentrations[product.concentration] : null;
  const volume =
    product.volumeMl !== null ? `${product.volumeMl} ${activeLocale === "ar" ? "مل" : "ml"}` : null;
  const title = [product.name, kind, volume].filter(Boolean).join(" ");
  const photo = primaryImageOf(product.images);

  return localeMetadata({
    locale: activeLocale,
    path: `/perfume/${product.slug}`,
    title,
    description: product.description,
    ogTitle: `${title} | KHEM`,
    ogDescription: product.description,
    // The bottle, not the house card, when the link is shared.
    ...(photo ? { image: { url: photo.url, alt: photo.alt || product.name } } : {}),
  });
}

/** Product detail page — the body is `<ProductDetail>`, shared with `/ritual/[slug]`. */
export default async function PerfumePage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { locale, slug } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // The segment is untrusted input: it is only ever matched against seeded
  // slugs, and an unknown value 404s rather than falling back to a product the
  // visitor did not ask for.
  const product = await getProductBySlug(activeLocale, slug);
  if (!product) notFound();

  return <ProductDetail locale={activeLocale} product={product} kind="FRAGRANCE" />;
}
