import Reveal from "@/src/components/animation/Reveal";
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
 * One new composition, presented in full: its stage, its story, its pyramid,
 * and the two actions. Chapters alternate ground (ivory, then obsidian) and
 * side, so a release of two reads as a sequence rather than a repeated block.
 * The stage is always dark — the flacon is lit, whatever the page around it.
 */
export default async function ArrivalChapter({
  entry,
  index,
  locale,
}: {
  entry: ArrivalEntry;
  index: number;
  locale: Locale;
}) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.arrival;
  const { product } = entry;
  const island = ltrIsland(locale);
  const dark = index % 2 === 1;
  const number = String(index + 1).padStart(2, "0");

  const tiers = [
    { label: dict.newArrival.notes.top, notes: product.topNotes },
    { label: dict.newArrival.notes.heart, notes: product.heartNotes },
    { label: dict.newArrival.notes.base, notes: product.baseNotes },
  ].filter((tier) => tier.notes.length > 0);

  const meta = joinTokens(
    product.concentration ? dict.product.concentrations[product.concentration] : null,
    entry.collectionName,
    formatVolume(product.volumeMl),
  );

  return (
    <section
      id={`arrival-${product.slug}`}
      className={`${dark ? "ground-obsidian" : "ground-ivory"} relative scroll-mt-20 overflow-hidden bg-ground-bg py-16 text-ground md:py-32`}
    >
      <span
        aria-hidden="true"
        dir="ltr"
        className={`pointer-events-none absolute bottom-0 select-none font-heading text-[9rem] leading-[0.75] text-ground-accent/10 md:text-[22rem] ${
          dark ? "start-[-1rem]" : "end-[-1rem]"
        }`}
      >
        {number}
      </span>

      <div className={`relative mx-auto grid max-w-350 items-center gap-10 lg:grid-cols-12 lg:gap-8 ${GUTTER}`}>
        <Reveal className={`lg:col-span-6 ${dark ? "lg:order-2 lg:col-start-7" : ""}`}>
          <div className="ground-obsidian relative flex h-[26rem] items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_60%_50%_at_50%_58%,#2a241b,#0d0d0d_75%)] pb-14 md:h-[42rem] md:pb-20">
            <BottleStage cutout={entry.cutout} image={primaryImageOf(product.images)} size="chapter" />
          </div>
        </Reveal>

        <Reveal delay={0.1} className={`lg:col-span-5 ${dark ? "lg:order-1" : "lg:col-start-8"}`}>
          <p className="eyebrow mb-4 text-ground-accent md:mb-5">{interpolate(copy.chapter, { number })}</p>
          <h2 {...island} className="font-heading text-4xl font-normal leading-[1.02] md:text-6xl">
            {product.name}
          </h2>
          {product.subtitle ? (
            <p dir="auto" className="mt-3 text-sm tracking-wide text-ground-muted md:mt-4">
              {product.subtitle}
            </p>
          ) : null}
          {meta ? (
            <p className="mt-3 text-[10px] uppercase tracking-[0.24em] text-ground-muted">{meta}</p>
          ) : null}

          <div className="gold-line my-7 w-16 md:my-9" />

          {product.story ? (
            <p dir="auto" className="mb-8 line-clamp-6 whitespace-pre-line text-[13px] leading-loose text-ground-muted md:mb-10 md:line-clamp-none md:text-sm">
              {product.story}
            </p>
          ) : null}

          {tiers.length > 0 ? (
            <dl className="m-0 border-t border-ground-border">
              {tiers.map((tier) => (
                <div key={tier.label} className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-ground-border py-3.5 md:grid-cols-[7rem_1fr] md:py-4">
                  <dt className="text-[10px] uppercase tracking-[0.24em] text-ground-accent">{tier.label}</dt>
                  <dd dir="auto" className="m-0 text-[13px] text-ground md:text-sm">
                    {tier.notes.join(" · ")}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3 md:mt-10">
            <ProductPrice
              priceInCents={product.priceInCents}
              promotion={product.promotion}
              showPercent
              className="me-3 font-heading text-2xl text-ground-accent"
            />
            <BagButton productId={product.id} inventory={product.inventory} className="btn-primary" />
            <LocaleLink href={`/perfume/${product.slug}`} className="btn btn-outline">
              {copy.readStory}
            </LocaleLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
