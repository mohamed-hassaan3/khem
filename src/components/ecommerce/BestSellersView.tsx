import { ChevronRight } from "lucide-react";
import Image from "next/image";

import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import BottleStage from "@/src/components/arrival/BottleStage";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import { GUTTER } from "@/src/components/collections/tone";
import BagButton from "@/src/components/ecommerce/BagButton";
import type { CollectionHeader } from "@/src/components/ecommerce/CollectionView";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import StarRating from "@/src/components/ecommerce/StarRating";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import NavGround from "@/src/components/NavGround";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import { getProductRatingSummary } from "@/src/services/comments";
import { getProductStory } from "@/src/services/product-story";
import type { ProductCardData } from "@/src/types/catalog";
import type { ProductRatingSummary } from "@/src/types/comments";

/**
 * Best Sellers — the house favourites (`prompts/quick-access-pages-redesign.md`).
 *
 * `products` arrive in rank order: `getBestSellerSlugs()` ranks by units sold
 * over its window and lets the admin's "Best seller" switch fill the rest. The
 * first three stand on a podium — the first on the tallest, darkest riser, in
 * the centre from `md` — each with its rank as a roman numeral, never a sales
 * figure. Stars appear only for a product with published reviews. From rank four
 * the list continues as ordinary product cards, with a discovery-set panel
 * among them; with three or fewer, that section is simply not drawn.
 *
 * The photograph is the stored `MerchPage` banner (editable in the admin), as
 * before.
 */
const ROMAN = ["I", "II", "III"] as const;
const CARD_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

interface Placed {
  product: ProductCardData;
  rank: number;
  rating: ProductRatingSummary;
  cutout: { url: string; alt: string } | null;
}

export default async function BestSellersView({
  locale,
  header,
  products,
  giftImage,
  arrivalImage,
}: {
  locale: Locale;
  header: CollectionHeader;
  products: readonly ProductCardData[];
  giftImage: { url: string; alt: string } | null;
  arrivalImage: { url: string; alt: string };
}) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.bestSellers;
  const island = ltrIsland(locale);

  const podium = products.slice(0, 3);
  const rest = products.slice(3);

  const placed: Placed[] = await Promise.all(
    podium.map(async (product, index) => {
      const [rating, story] = await Promise.all([
        getProductRatingSummary(product.slug),
        getProductStory(product.slug, locale, product.name),
      ]);
      return { product, rank: index + 1, rating, cutout: story.bottleCutout };
    }),
  );

  // On a podium the winner stands in the middle: II · I · III from `md`.
  const desktopOrder = ["md:order-2", "md:order-1", "md:order-3"];

  return (
    <div className="ground-ivory min-h-screen bg-ground-bg">
      <NavGround ground="obsidian" />

      {/* ── Opening: the stored banner, the name, the promise ── */}
      <section className="ground-obsidian relative overflow-hidden bg-ground-bg text-ground">
        <Image
          src={header.bannerUrl}
          alt={header.bannerAlt}
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/90 via-black/55 to-black/25" />

        <div className={`relative z-1 mx-auto max-w-350 pb-36 pt-16 md:pb-64 md:pt-24 ${GUTTER}`}>
          <nav aria-label={dict.collections.home} className="mb-6 flex items-center gap-1.5 md:mb-10">
            <LocaleLink href="/" className="text-[11px] tracking-wide text-ground-muted no-underline transition-colors duration-300 ease-out hover:text-ground">
              {dict.collections.home}
            </LocaleLink>
            <ChevronRight size={12} strokeWidth={1.25} aria-hidden="true" className="text-ground-muted rtl:rotate-180" />
            <span aria-current="page" className="text-[11px] tracking-wide text-ground">
              {header.name}
            </span>
          </nav>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
            <div>
              <p className="eyebrow mb-3 text-ground-accent md:mb-5">{copy.eyebrow}</p>
              <h1 dir="auto" className="font-heading text-5xl font-normal leading-[0.95] tracking-[0.02em] md:text-8xl">
                {header.name}
              </h1>
            </div>
            <p dir="auto" className="max-w-md text-[13px] leading-loose text-ground-muted md:text-[15px]">
              {header.description}
            </p>
          </div>
        </div>
      </section>

      {/* ── The podium ── */}
      {placed.length > 0 ? (
        <section className={`relative z-1 -mt-24 pb-16 md:-mt-44 md:pb-28 ${GUTTER}`}>
          <ol className="mx-auto m-0 grid max-w-350 list-none grid-cols-1 items-end gap-4 p-0 md:grid-cols-[1fr_1.2fr_1fr] md:gap-5">
            {placed.map((entry, index) => {
              const first = entry.rank === 1;
              const href = productHref(entry.product);
              return (
                <Reveal
                  as="li"
                  key={entry.product.id}
                  delay={revealStagger(first ? 0 : index + 1)}
                  className={`flex flex-col ${desktopOrder[index] ?? ""}`}
                >
                  <LocaleLink
                    href={href}
                    aria-label={entry.product.name}
                    className={`ground-obsidian group relative flex items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_60%_55%_at_50%_60%,#2a241b,#0d0d0d_78%)] pb-12 no-underline ${
                      first ? "h-[24rem] md:h-[34rem]" : "h-[17rem] md:h-[27rem]"
                    }`}
                  >
                    <BottleStage
                      cutout={entry.cutout}
                      image={entry.product.primaryImage}
                      size={first ? "chapter" : "podium"}
                      priority={first}
                      bottleClassName="transition-transform duration-700 ease-luxury-bezier group-hover:-translate-y-1.5"
                    />
                  </LocaleLink>

                  {/* The riser: the first is dark and tallest. */}
                  <div
                    className={`${first ? "ground-obsidian md:min-h-[17rem]" : "ground-sand md:min-h-[12rem]"} relative flex flex-col items-center justify-center gap-2 bg-ground-bg px-5 py-7 text-center text-ground`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute start-4 top-2 font-heading leading-none text-ground-accent/35 ${first ? "text-6xl" : "text-5xl"}`}
                      dir="ltr"
                    >
                      {ROMAN[index]}
                    </span>
                    <span className="sr-only">{interpolate(copy.rank, { rank: entry.rank })}</span>
                    {first ? <p className="eyebrow text-ground-accent">{copy.signature}</p> : null}

                    <LocaleLink
                      href={href}
                      {...island}
                      className={`font-heading tracking-[0.04em] text-ground no-underline transition-colors duration-300 ease-out hover:text-ground-accent ${first ? "text-3xl" : "text-2xl"}`}
                    >
                      {entry.product.name}
                    </LocaleLink>
                    <p className="text-[10px] uppercase tracking-[0.24em] text-ground-muted">
                      {entry.product.collectionName}
                    </p>

                    {entry.rating.count > 0 ? (
                      <p className="flex items-center gap-2 text-[11px] text-ground-muted">
                        <StarRating
                          value={entry.rating.average}
                          label={interpolate(copy.rating, { rating: entry.rating.average.toFixed(1) })}
                          size={12}
                          className="text-ground-accent"
                        />
                        <span dir="ltr">{entry.rating.average.toFixed(1)}</span>
                        <span>
                          ·{" "}
                          {entry.rating.count === 1
                            ? copy.reviewsOne
                            : interpolate(copy.reviews, { count: entry.rating.count })}
                        </span>
                      </p>
                    ) : null}

                    <ProductPrice
                      priceInCents={entry.product.priceInCents}
                      promotion={entry.product.promotion}
                      showPercent
                      className="font-heading text-lg text-ground-accent"
                    />
                    <BagButton
                      productId={entry.product.id}
                      inventory={entry.product.inventory}
                      className={`mt-2 w-full max-w-60 ${first ? "btn-gold" : "btn-primary"}`}
                    />
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </section>
      ) : (
        <p className={`py-24 text-center text-[13px] text-ground-muted ${GUTTER}`}>{dict.discovery.empty}</p>
      )}

      {/* ── The rest of the list, from rank four ── */}
      {rest.length > 0 ? (
        <section className={`border-t border-ground-border pb-16 pt-14 md:pb-28 md:pt-24 ${GUTTER}`}>
          <div className="mx-auto max-w-350">
            <p className="eyebrow mb-3">{copy.listEyebrow}</p>
            <h2 className="mb-8 font-heading text-3xl font-normal md:mb-12 md:text-5xl">{copy.listHeading}</h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4">
              {rest.map((product, index) => (
                <Reveal key={product.id} delay={revealStagger(index)} className="flex flex-col gap-2.5">
                  <span className="flex items-center gap-3 font-heading text-lg text-ground-accent" dir="ltr">
                    <span className="sr-only">{interpolate(copy.rank, { rank: index + 4 })}</span>
                    <span aria-hidden="true">{String(index + 4).padStart(2, "0")}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-ground-border" />
                  </span>
                  <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Where next: gifting and the newest release ── */}
      <section className={`ground-sand bg-ground-bg py-14 md:py-24 ${GUTTER}`}>
        <div className="mx-auto grid max-w-350 gap-4 md:grid-cols-3">
          <Reveal className="md:col-span-1">
            <LocaleLink href="/collections/discovery" className="ground-obsidian flex h-full min-h-64 flex-col justify-between gap-6 bg-ground-bg p-8 text-ground no-underline md:p-10">
              <p className="eyebrow text-ground-accent">{copy.insert.eyebrow}</p>
              <div>
                <h2 className="mb-3 font-heading text-2xl font-normal md:text-3xl">{copy.insert.heading}</h2>
                <p className="mb-6 text-[13px] leading-relaxed text-ground-muted">{copy.insert.body}</p>
                <span className="btn btn-outline">{copy.insert.cta}</span>
              </div>
            </LocaleLink>
          </Reveal>
          {[
            { href: "/collections/gift-set", copy: copy.gift, image: giftImage, delay: 0.08 },
            { href: "/new-arrival", copy: copy.arrival, image: arrivalImage, delay: 0.16 },
          ].map((panel) => (
            <Reveal key={panel.href} delay={panel.delay}>
              <LocaleLink
                href={panel.href}
                className="ground-obsidian group relative flex h-full min-h-72 flex-col justify-end overflow-hidden bg-ground-bg p-8 text-ground no-underline md:min-h-96 md:p-10"
              >
                {panel.image ? (
                  <Image
                    src={panel.image.url}
                    alt={panel.image.alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-1000 ease-luxury-bezier group-hover:scale-105"
                  />
                ) : null}
                <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 via-black/40 to-black/5" />
                <div className="relative">
                  <p className="eyebrow mb-3 text-ground-accent">{panel.copy.eyebrow}</p>
                  <h2 className="mb-2 font-heading text-2xl font-normal md:text-3xl">{panel.copy.heading}</h2>
                  <p className="mb-5 text-[13px] leading-relaxed text-ground-muted">{panel.copy.body}</p>
                  <span className="text-[11px] uppercase tracking-[0.24em] text-ground-accent">
                    {panel.copy.cta} <span aria-hidden="true" className="inline-block rtl:rotate-180">→</span>
                  </span>
                </div>
              </LocaleLink>
            </Reveal>
          ))}
        </div>
      </section>

      <ServicesStrip tone="light" />
    </div>
  );
}
