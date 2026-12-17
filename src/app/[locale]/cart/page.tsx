import type { Metadata } from "next";
import { Suspense } from "react";

import BagRestore from "@/src/components/ecommerce/BagRestore";
import CartView from "@/src/components/ecommerce/CartView";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { getProductCardsByCollection } from "@/src/services/products";

/**
 * ISR, 15 minutes.
 *
 * AGENTS.md §8 lists `/cart` as Force Dynamic, which assumes a server-held
 * cart. Today the bag lives in the visitor's browser and this route renders no
 * per-visitor data at all — only the catalog the island resolves ids against —
 * so a dynamic render would cost a function invocation per view and buy
 * nothing. The revalidate window matches the PDP because both surfaces show
 * live catalog prices — fifteen minutes, for the reason `/perfume/[slug]`
 * records. A catalog write does not
 * wait for the window either — `revalidateProduct()` names this path — and the
 * price a visitor is charged is resolved server-side in `src/actions/checkout.ts`
 * regardless of what any cached bag shows.
 *
 * Clerk has since landed and this is still the right treatment: a guest must
 * be able to fill a bag before signing in, so `/cart` is deliberately absent
 * from the protected matcher in `src/proxy.ts`. **Restore `force-dynamic`
 * when the cart itself moves to Supabase**, at which point the lines become
 * server state tied to a `userId`.
 */
export const revalidate = 900;

const PATH = "/cart";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(activeLocale);

  return {
    ...localeMetadata({
      locale: activeLocale,
      path: PATH,
      title: dict.cart.meta.title,
      description: dict.cart.meta.description,
    }),
    // A shopping bag is a session surface with nothing to index; links out of
    // it still deserve to be followed.
    robots: { index: false, follow: true },
  };
}

/** Shopping bag. */
export default async function CartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout has already rejected any segment that is not a real locale.
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // The whole catalog: `localStorage` is unreadable on the server, so the
  // page cannot know *which* products to fetch. A dozen card projections is
  // cheaper than the round trip that knowing would cost.
  //
  // Fetched after the locale, which decides which language the cards carry.
  const catalog = await getProductCardsByCollection(activeLocale);

  return (
    <>
      <CartView locale={activeLocale} catalog={catalog} />
      {/*
        The "Complete your order" link from the payment-not-completed letter.
        Outside CartView so it survives the bag going from empty to full, and
        in its own Suspense boundary because it reads the query string on a
        prerendered page.
      */}
      <Suspense fallback={null}>
        <BagRestore />
      </Suspense>
    </>
  );
}
