import type { Metadata } from "next";

import NavGround from "@/src/components/NavGround";
import Reveal from "@/src/components/animation/Reveal";
import ArrivalShowcase from "@/src/components/ecommerce/ArrivalShowcase";
import NewArrivalHero from "@/src/components/ecommerce/NewArrivalHero";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { getNewArrivals } from "@/src/services/products";

/**
 * ISR, 1 hour — a backstop, not the freshness mechanism.
 *
 * `revalidateProduct()` re-renders this page whenever a product carrying the
 * NEW_ARRIVAL tag is written, so the window only has to catch what that misses.
 *
 * On Vercel it was a day, to keep ISR writes inside the plan. On the VPS a
 * regeneration is one render, and an hour bounds how long an edit made outside
 * the admin (SQL Editor, a migration) can stay unseen. See `prompts/seo-sitemap.md`.
 */
export const revalidate = 3600;

const PATH = "/new-arrival";

/**
 * The hero photograph belongs to the page, not to a product: neither flacon
 * should stand in for both, so this is texture rather than a bottle — dark
 * marble, the surface the showcase panels sit on. One of the vetted Unsplash
 * ids; every image URL is a vetted host in `next.config.ts`.
 */
const HERO_IMAGE =
  "https://images.unsplash.com/photo-1747696766706-5485b39bf358?w=1800&h=1200&fit=crop&auto=format";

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

  return localeMetadata({
    locale: activeLocale,
    path: PATH,
    title: dict.newArrival.meta.title,
    description: dict.newArrival.meta.description,
    ogTitle: dict.newArrival.meta.ogTitle,
    ogDescription: dict.newArrival.meta.ogDescription,
  });
}

/**
 * New arrivals — the showroom.
 *
 * A page of two products rather than a grid of many, so each one gets a full
 * editorial panel. Membership is the `NEW_ARRIVAL` tag on the catalog row: a
 * merchandiser retires an arrival by removing the tag, and this route needs no
 * edit. An empty result renders the empty state rather than 404ing — "nothing
 * new this season" is a true answer, not a missing page.
 */
export default async function NewArrivalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout has already rejected any segment that is not a real locale.
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  // Fetched after the locale, which decides which language comes back.
  const arrivals = await getNewArrivals(activeLocale);
  const dict = await getDictionary(activeLocale);

  const count =
    arrivals.length === 1
      ? dict.newArrival.countOne
      : interpolate(dict.newArrival.count, { count: arrivals.length });

  return (
    <div className="ground-ivory min-h-screen">
      <NavGround ground="ivory" />
      <NewArrivalHero
        eyebrow={dict.newArrival.eyebrow}
        titleLead={dict.newArrival.titleLead}
        titleAccent={dict.newArrival.titleAccent}
        description={dict.newArrival.description}
        count={count}
        imageUrl={HERO_IMAGE}
        imageAlt={dict.newArrival.heroImageAlt}
      />

      {arrivals.length === 0 ? (
        <p className="px-4 md:px-6 py-16 md:py-32 text-center text-[13px] leading-loose text-ground-muted">
          {dict.newArrival.empty}
        </p>
      ) : (
        arrivals.map((product, index) => (
          <ArrivalShowcase
            key={product.id}
            product={product}
            locale={activeLocale}
            index={index}
            total={arrivals.length}
          />
        ))
      )}

      {/* ── CLOSING BAND ────────────────────────────── */}
      <section className="ground-sand border-t border-ground-border px-4 py-14 sm:px-6 md:px-10 lg:px-12 xl:px-16 md:py-30">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-5">{dict.newArrival.closing.eyebrow}</p>

          <h2 className="font-heading text-3xl font-normal text-ground sm:text-4xl">
            {dict.newArrival.closing.heading}
          </h2>

          <div className="gold-line mx-auto my-8 w-16" />

          <p className="mb-6 md:mb-10 text-[13px] leading-loose text-ground-muted">
            {dict.newArrival.closing.body}
          </p>

          {/* The whole catalogue, unfiltered — the band offers what this page
              is *not* showing, so filtering it to these same two products
              would be a link back to where the visitor already is. */}
          <LocaleLink href="/collections" className="btn btn-outline">
            {dict.newArrival.closing.cta}
          </LocaleLink>
        </Reveal>
      </section>
    </div>
  );
}
