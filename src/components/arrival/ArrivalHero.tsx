import Image from "next/image";

import BottleStage, { primaryImageOf } from "@/src/components/arrival/BottleStage";
import type { ArrivalEntry } from "@/src/components/arrival/types";
import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER } from "@/src/components/collections/tone";
import { formatVolume, joinTokens } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland } from "@/src/lib/i18n/rtl";

/**
 * The unveiling — the first screen of `/new-arrival`.
 *
 * The newest composition (the first `NEW_ARRIVAL` row) stands in gold light on
 * black, in front of its collection's name set as a hollow display word — today
 * "Noir". A gold line draws down the centre as the page opens, the flacon rises
 * into place, and the name settles. The buy controls are on this screen: a
 * launch page that makes the visitor scroll to buy the launch has buried it.
 *
 * The photograph behind is atmosphere, not product — incense smoke on black —
 * and is a code constant (the page has no banner field), listed with its AI
 * replacement prompt in `src/docs/quick-access-banner-prompts.md`.
 */
export interface ArrivalHeroProps {
  entry: ArrivalEntry;
  locale: Locale;
  countLabel: string;
  background: { url: string; alt: string };
}

export default async function ArrivalHero({ entry, locale, countLabel, background }: ArrivalHeroProps) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.arrival;
  const { product } = entry;
  // Names are Latin proper nouns in both trees.
  const island = ltrIsland(locale);

  const meta = joinTokens(
    product.concentration ? dict.product.concentrations[product.concentration] : null,
    formatVolume(product.volumeMl),
  );

  return (
    <section
      id="arrival-hero"
      className="ground-obsidian relative flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-ground-bg text-ground md:min-h-[calc(100svh-7.5rem)] lg:min-h-[44rem]"
    >
      <Image
        src={background.url}
        alt={background.alt}
        fill
        // Atmosphere, not the subject: the flacon is the LCP and is fetched
        // first (BottleStage `priority`); the smoke loads eagerly but behind it.
        loading="eager"
        fetchPriority="low"
        sizes="100vw"
        className="object-cover opacity-70"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,rgb(42_36_27/0.55),rgb(13_13_13/0.85)_60%,rgb(10_10_10)_100%)]"
      />

      {/* The hollow word — the collection's name behind the flacon. */}
      {entry.collectionName ? (
        <p
          aria-hidden="true"
          {...island}
          className="qa-outline pointer-events-none absolute inset-x-0 top-[16%] select-none overflow-hidden whitespace-nowrap text-center font-heading text-[30vw] leading-none tracking-[0.04em] md:top-[8%] md:text-[17rem]"
        >
          {entry.collectionName.toUpperCase()}
        </p>
      ) : null}

      {/* The gold line that opens the page. */}
      <span
        aria-hidden="true"
        className="qa-draw pointer-events-none absolute start-1/2 top-0 h-[46%] w-px bg-linear-to-b from-gold/0 via-gold/60 to-gold/0"
      />

      <div className={`relative z-1 mx-auto flex w-full max-w-350 flex-1 flex-col justify-end pb-8 pt-14 md:pb-10 md:pt-12 ${GUTTER}`}>
        <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-8">
          {/* The flacon — first on a phone, the centre column from `lg`. */}
          <BottleStage
            cutout={entry.cutout}
            image={primaryImageOf(product.images)}
            size="hero"
            priority
            className="lg:order-2 lg:col-span-4 lg:pb-6"
            bottleClassName="qa-rise [--qa-delay:0.35s]"
          />

          <div className="text-center lg:order-1 lg:col-span-4 lg:text-start">
            <p className="eyebrow mb-4 text-ground-accent md:mb-5">
              {copy.eyebrow}
              {entry.collectionName ? (
                <span className="text-ground-muted"> · {interpolate(copy.fromCollection, { name: entry.collectionName })}</span>
              ) : null}
            </p>
            <h1
              {...island}
              className="qa-settle font-heading text-[2.9rem] font-normal leading-[0.98] tracking-[0.04em] text-ground sm:text-6xl md:text-7xl"
            >
              {product.name}
            </h1>
            {product.subtitle ? (
              <p dir="auto" className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-ground-muted md:mt-6 md:text-[15px] lg:mx-0">
                {product.subtitle}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 lg:order-3 lg:col-span-4 lg:ms-auto lg:w-full lg:max-w-xs">
            {meta ? (
              <p className="flex justify-center border-b border-ground-border pb-3 text-[10px] uppercase tracking-[0.24em] text-ground-muted lg:justify-between">
                {meta}
              </p>
            ) : null}
            <ProductPrice
              priceInCents={product.priceInCents}
              promotion={product.promotion}
              showPercent
              className="text-center font-heading text-2xl text-ground-accent lg:text-start"
            />
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
              <BagButton productId={product.id} inventory={product.inventory} className="btn-gold" />
              <LocaleLink href={`/perfume/${product.slug}`} className="btn btn-outline justify-center">
                {dict.newArrival.cta}
              </LocaleLink>
            </div>
          </div>
        </div>

        <div className="mt-8 hidden items-center justify-center gap-5 md:flex">
          <span className="text-[10px] uppercase tracking-[0.3em] text-ground-muted">{countLabel}</span>
          <span aria-hidden="true" className="h-9 w-px bg-linear-to-b from-gold to-gold/0" />
          <span className="text-[10px] uppercase tracking-[0.3em] text-ground-muted">{copy.scroll}</span>
        </div>
      </div>
    </section>
  );
}
