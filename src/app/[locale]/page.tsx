import type { Metadata } from "next";

import HomePage from "@/src/components/home/HomePage";
import IntroLogoPreload from "@/src/components/intro/IntroLogoPreload";
import { isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { getHomeStyle } from "@/src/services/settings";

/**
 * ISR, 1 hour — a backstop, not the freshness mechanism.
 *
 * `src/lib/admin/revalidate.ts` re-renders the home page on every write that
 * reaches it — a product, a collection, an article, the hero, the craft pillars,
 * the boutique settings, the page style — so the window only has to catch what
 * none of them announce.
 *
 * On Vercel it was a day, to keep ISR writes inside the plan. On the VPS a
 * regeneration is one render, and an hour bounds how long an edit made outside
 * the admin (SQL Editor, a migration) can stay unseen. See `prompts/seo-sitemap.md`.
 */
export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = await getDictionary(locale);

  return localeMetadata({
    locale: isLocale(locale) ? locale : "en",
    path: "/",
    title: dict.home.meta.title,
    description: dict.home.meta.description,
  });
}

/**
 * The home page, in whichever style the house chose
 * (`"BoutiqueSetting"."homeStyle"`, Content → Home page, step 1).
 *
 * This route never reads the visitor: the admin-only preview of the *other*
 * style is a separate, dynamic route (`home-preview/[style]`), so `/` stays
 * statically regenerated.
 */
export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout has already rejected any segment that is not a real locale.
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const style = await getHomeStyle();

  return (
    <>
      {/* The intro plays here only, and its artwork is this page's LCP. */}
      <IntroLogoPreload />
      <HomePage locale={activeLocale} style={style} />
    </>
  );
}
