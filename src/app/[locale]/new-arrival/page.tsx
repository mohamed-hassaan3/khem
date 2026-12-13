import type { Metadata } from "next";

import NavGround from "@/src/components/NavGround";
import Reveal from "@/src/components/animation/Reveal";
import ArrivalBand from "@/src/components/arrival/ArrivalBand";
import ArrivalChapter from "@/src/components/arrival/ArrivalChapter";
import ArrivalHero from "@/src/components/arrival/ArrivalHero";
import ArrivalLineup from "@/src/components/arrival/ArrivalLineup";
import ArrivalStickyBar from "@/src/components/arrival/ArrivalStickyBar";
import type { ArrivalEntry } from "@/src/components/arrival/types";
import DiscoverySplit from "@/src/components/collections/DiscoverySplit";
import NotesTicker from "@/src/components/collections/NotesTicker";
import { GUTTER } from "@/src/components/collections/tone";
import NewsletterForm from "@/src/components/home/NewsletterForm";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { LOCALES, isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { getBenefitSettings } from "@/src/services/benefits";
import { getProductStory } from "@/src/services/product-story";
import {
  getCatalogProductCards,
  getCollectionBySlug,
  getNewArrivals,
} from "@/src/services/products";
import type { ProductCardData } from "@/src/types/catalog";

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
 * The page's two photographs. Neither is a product — products bring their own
 * flacons — so both are atmosphere: incense smoke on black, the Noir mood the
 * release opened with. Code constants because the page has no banner field;
 * the AI prompts to replace them with house photography are in
 * `src/docs/quick-access-banner-prompts.md`. Both are house-hosted copies on
 * Cloudinary (originally Unsplash photographs, moved 2026-12-13).
 */
const HERO_IMAGE =
  "https://res.cloudinary.com/co1xzkhf/image/upload/v1797161686/incense-smoke-new-arrival-hero.webp";
const BAND_IMAGE =
  "https://res.cloudinary.com/co1xzkhf/image/upload/v1797161658/new-arrival-band.webp";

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
 * The discovery set that carries this release, if there is one: the set whose
 * contents name the most arrivals, the smaller box winning a tie (a set made
 * *for* the release beats the whole library that happens to include it).
 * Contents are free text ("KYPHI - 10ML"), so the match is a case-insensitive
 * containment of the product name.
 */
function releaseSetFor(arrivalNames: readonly string[], cards: readonly ProductCardData[]) {
  const names = arrivalNames.map((name) => name.toLowerCase());
  let best: { set: ProductCardData; hits: number } | null = null;

  for (const set of cards) {
    if (set.collectionKind !== "DISCOVERY" || set.inventory === 0) continue;
    const hits = names.filter((name) =>
      set.includes.some((entry) => entry.toLowerCase().includes(name)),
    ).length;
    if (hits === 0) continue;
    if (
      !best ||
      hits > best.hits ||
      (hits === best.hits && set.includes.length < best.set.includes.length)
    ) {
      best = { set, hits };
    }
  }
  return best?.set ?? null;
}

/**
 * New arrivals — the unveiling (`prompts/quick-access-pages-redesign.md`).
 *
 * Membership is unchanged: the `NEW_ARRIVAL` tag on the catalog row (today the
 * two Noir extraits). The first arrival headlines the hero; every arrival has a
 * tile in the lineup and a full chapter. An empty release renders the empty
 * state rather than 404ing — "nothing new this season" is a true answer.
 */
export default async function NewArrivalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout has already rejected any segment that is not a real locale.
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [arrivals, dict, catalog, benefits] = await Promise.all([
    getNewArrivals(activeLocale),
    getDictionary(activeLocale),
    getCatalogProductCards(activeLocale),
    getBenefitSettings(),
  ]);
  const copy = dict.quickAccess.arrival;

  const collectionSlugs = [...new Set(arrivals.map((product) => product.collectionSlug))];
  const [collections, stories] = await Promise.all([
    Promise.all(collectionSlugs.map((slug) => getCollectionBySlug(activeLocale, slug))),
    Promise.all(arrivals.map((product) => getProductStory(product.slug, activeLocale, product.name))),
  ]);
  const collectionName = new Map(
    collections.flatMap((collection) => (collection ? [[collection.slug, collection.name] as const] : [])),
  );

  const entries: ArrivalEntry[] = arrivals.map((product, index) => ({
    product,
    collectionName: collectionName.get(product.collectionSlug) ?? null,
    cutout: stories[index].bottleCutout,
    filmUrl: stories[index].filmUrl,
  }));

  const count =
    arrivals.length === 1
      ? dict.newArrival.countOne
      : interpolate(dict.newArrival.count, { count: arrivals.length });

  const headliner = entries[0] ?? null;
  const notes = [...new Set(arrivals.flatMap((product) => [...product.topNotes, ...product.heartNotes, ...product.baseNotes]))];
  const releaseSet = releaseSetFor(arrivals.map((product) => product.name), catalog);

  return (
    <div className="ground-obsidian min-h-screen bg-ground-bg">
      <NavGround ground="obsidian" />

      {headliner ? (
        <>
          <ArrivalHero
            entry={headliner}
            locale={activeLocale}
            countLabel={count}
            background={{ url: HERO_IMAGE, alt: copy.heroImageAlt }}
          />

          <NotesTicker notes={notes} tone="dark" />

          <ArrivalLineup entries={entries} locale={activeLocale} heading={count} />

          {entries.map((entry, index) => (
            <div key={entry.product.id}>
              <ArrivalChapter entry={entry} index={index} locale={activeLocale} />
              {/* The breath after the headliner's chapter. */}
              {index === 0 ? (
                <ArrivalBand
                  locale={activeLocale}
                  image={{ url: BAND_IMAGE, alt: copy.bandImageAlt }}
                  filmHref={entry.filmUrl ? `/perfume/${entry.product.slug}#pdp-film` : null}
                />
              ) : null}
            </div>
          ))}

          {releaseSet ? (
            <DiscoverySplit
              set={releaseSet}
              locale={activeLocale}
              tone="light"
              copy={{
                eyebrow: copy.releaseSet.eyebrow,
                body: benefits.discoveryCreditEnabled
                  ? dict.discovery.promise.steps.unlock.body
                  : releaseSet.description,
                cta: copy.releaseSet.cta,
              }}
            />
          ) : null}

          <section className={`ground-obsidian border-t border-gold/20 bg-ground-bg py-16 text-center text-ground md:py-28 ${GUTTER}`}>
            <Reveal className="mx-auto max-w-xl">
              <p className="eyebrow mb-4 text-ground-accent">{copy.notify.eyebrow}</p>
              <h2 className="font-heading text-3xl font-normal md:text-5xl">{copy.notify.heading}</h2>
              <p className="mx-auto mb-8 mt-4 max-w-md text-[13px] leading-loose text-ground-muted md:mb-10 md:text-sm">
                {copy.notify.body}
              </p>
              {/* The form is the home page's, drawn for a light ground; on
                  black its ink button disappears, so it takes the gold here. */}
              <div className="text-start [&_button[type=submit]]:bg-gold [&_button[type=submit]]:text-background [&_button[type=submit]:hover]:bg-gold-soft">
                <NewsletterForm />
              </div>
            </Reveal>
          </section>

          <ArrivalStickyBar
            productId={headliner.product.id}
            name={headliner.product.name}
            priceInCents={headliner.product.priceInCents}
            promotion={headliner.product.promotion}
            volumeMl={headliner.product.volumeMl}
            inventory={headliner.product.inventory}
            locale={activeLocale}
            bottleCutout={headliner.cutout}
          />
        </>
      ) : (
        <section className={`ground-obsidian flex min-h-[70svh] flex-col items-center justify-center bg-ground-bg pt-24 text-center text-ground ${GUTTER}`}>
          <p className="eyebrow mb-5 text-ground-accent">{dict.newArrival.eyebrow}</p>
          <h1 className="font-heading text-4xl font-normal md:text-6xl">
            {dict.newArrival.titleLead} <span className="text-ground-accent">{dict.newArrival.titleAccent}</span>
          </h1>
          <p className="mt-6 max-w-md text-[13px] leading-loose text-ground-muted">{dict.newArrival.empty}</p>
        </section>
      )}

      {/* ── CLOSING BAND ────────────────────────────── */}
      <section className={`ground-sand border-t border-ground-border bg-ground-bg py-14 text-ground md:py-28 ${GUTTER}`}>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-5">{dict.newArrival.closing.eyebrow}</p>

          <h2 className="font-heading text-3xl font-normal text-ground sm:text-4xl">
            {dict.newArrival.closing.heading}
          </h2>

          <div className="gold-line mx-auto my-8 w-16" />

          <p className="mb-6 text-[13px] leading-loose text-ground-muted md:mb-10">
            {dict.newArrival.closing.body}
          </p>

          {/* The whole catalogue, unfiltered — the band offers what this page
              is *not* showing. */}
          <LocaleLink href="/collections" className="btn btn-outline">
            {dict.newArrival.closing.cta}
          </LocaleLink>
        </Reveal>
      </section>
    </div>
  );
}
