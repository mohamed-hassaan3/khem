import Image from "next/image";
import { Fragment, type ReactNode } from "react";

import emblem from "@/public/logo/logo-transparent.webp";
import NavGround from "@/src/components/NavGround";
import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import HeroFilm from "@/src/components/home/HeroFilm";
import InViewVideo from "@/src/components/home/InViewVideo";
import NewsletterForm from "@/src/components/home/NewsletterForm";
import TestimonialCarousel from "@/src/components/home/TestimonialCarousel";
import EditorialStack from "@/src/components/home/editorial/EditorialStack";
import HeroFrameSlides from "@/src/components/home/editorial/HeroFrameSlides";
import type { HomeData } from "@/src/components/home/home-data";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatArticleDate } from "@/src/lib/format";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland, readingArrow } from "@/src/lib/i18n/rtl";
import {
  resolveCopy,
  storedCopy,
  type CopyTextField,
  type LandingSectionKey,
} from "@/src/lib/landing-sections";
import { SCENT_PROFILE_SLUGS } from "@/src/lib/scent-profiles";

/*
 * The Editorial home page — the design canvas "KHEM — Landing Page Mock"
 * (prompts/home-page-style-switch.md, Part B).
 *
 * Same data as Classic, from the same `loadHomeData()`, in the same order and
 * with the same sections hidden; what differs is the composition: a split
 * first screen with a portrait frame, a calmer vertical rhythm, and grids where
 * Classic has sliders.
 *
 * Every band hides itself when it has nothing to show, as Classic's do.
 */

/** Roman ordinals for the collection cards. */
const ORDINALS = ["I", "II", "III", "IV"] as const;

/* ── Shared pieces ─────────────────────────────────────────── */

/** The page's one horizontal measure. */
const WRAP = "mx-auto w-full max-w-[1280px] px-6 md:px-[clamp(20px,5vw,72px)]";

/** The vertical rhythm: 72px on a phone, opening to 168px on a wide screen. */
const SECTION = "py-18 md:py-[clamp(96px,11vw,168px)]";

const EYEBROW =
  "font-heading text-[10px] uppercase tracking-[0.32em] text-ground-accent md:text-[11px] md:tracking-[0.34em]";

const H2 =
  "font-heading text-[30px] font-normal leading-[1.1] text-ground md:text-[clamp(32px,3.8vw,54px)] md:leading-[1.08]";

const H2_CENTRED =
  "font-heading text-[30px] font-normal leading-[1.1] text-ground md:text-[clamp(34px,4.2vw,60px)] md:leading-[1.08]";

const LEDE = "text-[15px] leading-[1.8] text-ground-muted md:text-base";

const TEXT_LINK =
  "inline-flex min-h-11 items-center border-b border-gold pb-1 font-heading text-[11px] uppercase tracking-[0.22em] text-ground no-underline transition-colors duration-300 ease-luxury-bezier hover:text-ground-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ground-accent";

const BUTTON_PRIMARY =
  "inline-flex min-h-12 w-full items-center justify-center rounded-[2px] border border-ink bg-ink px-9 font-heading text-[11px] uppercase tracking-[0.22em] text-ivory no-underline transition-colors duration-300 ease-luxury-bezier hover:bg-black hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ground-accent sm:w-auto";

const BUTTON_OUTLINE =
  "inline-flex min-h-12 w-full items-center justify-center rounded-[2px] border border-ink bg-transparent px-9 font-heading text-[11px] uppercase tracking-[0.22em] text-ground no-underline transition-colors duration-300 ease-luxury-bezier hover:bg-ink hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ground-accent sm:w-auto";

/** A card image's slow zoom — 1.4 s on the luxury curve, no bounce. */
const ZOOM =
  "object-cover transition-transform duration-[1400ms] ease-luxury-bezier group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

/** Label, heading and an optional link on the other side. */
function BandHeader({
  eyebrow,
  heading,
  action,
}: {
  eyebrow: string;
  heading: string;
  action?: ReactNode;
}) {
  return (
    <Reveal className="mb-9 flex flex-wrap items-end justify-between gap-6 md:mb-[clamp(48px,5vw,80px)]">
      <div>
        <p className={`${EYEBROW} mb-4 md:mb-5.5`}>{eyebrow}</p>
        <h2 className={H2}>{heading}</h2>
      </div>
      {action}
    </Reveal>
  );
}

/** Label, heading and an optional paragraph, centred. */
function CentredHeader({
  eyebrow,
  heading,
  intro,
}: {
  eyebrow: string;
  heading: string;
  intro: string | null;
}) {
  return (
    <Reveal className="mx-auto mb-9 max-w-160 md:mb-[clamp(56px,6vw,96px)] md:text-center">
      <p className={`${EYEBROW} mb-4 md:mb-6`}>{eyebrow}</p>
      <h2 className={H2_CENTRED}>{heading}</h2>
      {intro ? (
        <p className={`${LEDE} mt-5 md:mx-auto md:mt-7 md:max-w-125`}>{intro}</p>
      ) : null}
    </Reveal>
  );
}

/**
 * A heading whose last word is set in gold — the hero's "Essence of
 * *Heritage*". One word stays plain: a single word in gold is just a gold word.
 */
function AccentHeading({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <span className="text-ground-accent">{last}</span>
    </>
  );
}

/* ── The page ──────────────────────────────────────────────── */

export default function EditorialHome({ data }: { data: HomeData }) {
  const {
    locale,
    dict,
    sections,
    collections,
    products,
    featuredProduct,
    featuredImage,
    craftPillars,
    ingredients,
    articles,
    testimonials,
    hero,
    heroMedia,
    newArrival,
    newArrivalHasContent,
  } = data;

  const island = ltrIsland(locale);
  const arrow = readingArrow(locale);

  /** A section's wording: the desk's, else the dictionary's. */
  const t = (key: LandingSectionKey, field: CopyTextField, fallback: string) =>
    resolveCopy(data.section(key)?.copy ?? {}, field, locale, fallback);
  /** A field with no house default: shown only when the desk typed it. */
  const typed = (key: LandingSectionKey, field: CopyTextField) =>
    storedCopy(data.section(key)?.copy ?? {}, field, locale);

  /* ── First screen ─────────────────────────────────────── */

  const headline = hero?.headline ?? dict.home.hero.tagline;
  const lede = hero?.description ?? dict.home.editorial.heroLede;
  const buttonLabel = hero?.buttonLabel ?? dict.home.hero.exploreCollections;
  const buttonHref = hero?.buttonHref ?? "/collections/fragrances";
  const strip = (typed("hero", "strip") ?? "")
    .split("·")
    .map((word) => word.trim())
    .filter(Boolean);

  const heroCopy = (
    <div className={heroMedia ? "" : "mx-auto max-w-180 text-center"}>
      <p className={`${EYEBROW} mb-5 md:mb-9`}>
        {t("hero", "eyebrow", dict.home.editorial.heroEyebrow)}
      </p>
      <h1 className="font-heading text-[42px] font-normal uppercase leading-[1.04] text-ground md:text-[clamp(44px,6.4vw,96px)] md:leading-[1.02] md:tracking-[0.02em]">
        <AccentHeading text={headline} />
      </h1>
      <div
        aria-hidden="true"
        className={`my-7 h-px w-16 bg-gold md:my-11 md:w-24 ${heroMedia ? "" : "mx-auto"}`}
      />
      <p
        className={`text-[15px] leading-[1.8] text-ground-muted md:text-[clamp(16px,1.25vw,18px)] md:leading-[1.85] ${
          heroMedia ? "max-w-110" : "mx-auto max-w-120"
        }`}
      >
        {lede}
      </p>
      <div
        className={`mt-9 flex flex-col items-center gap-5 sm:flex-row sm:gap-7 md:mt-14 ${
          heroMedia ? "sm:items-center" : "sm:justify-center"
        }`}
      >
        <LocaleLink href={buttonHref} className={BUTTON_PRIMARY}>
          {buttonLabel}
        </LocaleLink>
        <LocaleLink href="/search" className={TEXT_LINK}>
          {dict.home.hero.findScent}
        </LocaleLink>
      </div>
    </div>
  );

  const heroBand = (
    <>
      <section className="ground-ivory pt-10 pb-18 md:pt-[clamp(64px,9vw,136px)] md:pb-[clamp(96px,11vw,160px)]">
        {heroMedia && hero ? (
          <div className={`${WRAP} grid items-center gap-11 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-[clamp(48px,7vw,112px)]`}>
            <Reveal>{heroCopy}</Reveal>
            <figure className="relative order-first m-0 aspect-4/5 overflow-hidden rounded-[2px] bg-ink md:order-none">
              {hero.mediaType === "VIDEO" && hero.videoUrl ? (
                <HeroFilm
                  url={hero.videoUrl}
                  fallbackPosterUrl={hero.videoPosterUrl}
                  alt={hero.videoAlt ?? dict.home.hero.video}
                />
              ) : (
                <HeroFrameSlides
                  slides={hero.slides}
                  durationMs={hero.slideDurationMs}
                />
              )}
            </figure>
          </div>
        ) : (
          <div className={WRAP}>
            <Reveal>{heroCopy}</Reveal>
          </div>
        )}
      </section>

      {strip.length > 0 ? (
        <div className="ground-ivory border-y border-ground-border">
          <ul
            className={`${WRAP} m-0 flex list-none flex-wrap items-center justify-center gap-x-10 gap-y-3 py-6.5 font-heading text-[10px] uppercase tracking-[0.26em] text-ground-muted md:justify-between md:text-[11px]`}
          >
            {strip.map((word, index) => (
              <Fragment key={`${word}-${index}`}>
                {index > 0 ? (
                  <li aria-hidden="true" className="hidden text-gold md:block">
                    ◆
                  </li>
                ) : null}
                <li>{word}</li>
              </Fragment>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );

  /* ── Bands ─────────────────────────────────────────────── */

  const bands: Record<LandingSectionKey, ReactNode> = {
    hero: heroBand,

    collections:
      collections.length > 0 ? (
        <section className={`ground-sand ${SECTION}`}>
          <div className={WRAP}>
            <CentredHeader
              eyebrow={t("collections", "eyebrow", dict.home.collections.eyebrow)}
              heading={t("collections", "heading", dict.home.collections.heading)}
              intro={typed("collections", "intro")}
            />
          </div>

          {/* Phone: a swipe rail. `md+`: four across. */}
          <ul className="khem-scroll-track m-0 flex list-none snap-x snap-mandatory scroll-px-6 gap-3.5 overflow-x-auto overflow-y-hidden px-6 pb-1 md:mx-auto md:grid md:max-w-[1280px] md:grid-cols-4 md:gap-[clamp(20px,2.2vw,32px)] md:overflow-visible md:px-[clamp(20px,5vw,72px)]">
            {collections.slice(0, 4).map((collection, index) => (
              <Reveal
                as="li"
                key={collection.id}
                delay={revealStagger(index)}
                className="w-59 flex-none snap-start md:w-auto"
              >
                <LocaleLink
                  href={`/collections/${collection.slug}`}
                  className="group block text-ground no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ground-accent"
                >
                  <div className="relative aspect-4/5 overflow-hidden rounded-[2px] bg-stone">
                    <Image
                      src={collection.cardUrl}
                      alt={collection.cardAlt}
                      fill
                      sizes="(min-width: 768px) 25vw, 236px"
                      className={ZOOM}
                    />
                  </div>
                  <p className="mt-4.5 font-heading text-[9px] uppercase tracking-[0.26em] text-ground-accent md:mt-7 md:text-[10px] md:tracking-[0.28em]">
                    {interpolate(dict.home.collections.ordinal, {
                      ordinal: ORDINALS[index] ?? index + 1,
                    })}
                  </p>
                  <h3 className="mt-2 font-heading text-lg font-normal tracking-[0.04em] md:mt-3 md:text-[22px]">
                    {collection.name}
                  </h3>
                </LocaleLink>
              </Reveal>
            ))}
          </ul>

          <div className={WRAP}>
            <nav
              aria-label={dict.home.collections.byScent}
              className="mt-11 flex flex-col gap-4 md:mt-[clamp(64px,7vw,104px)] md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-3.5 md:border-t md:border-ground-border md:pt-12"
            >
              <p className="m-0 font-heading text-[10px] uppercase tracking-[0.28em] text-ground-muted md:me-4.5 md:text-[11px] md:tracking-[0.3em]">
                {dict.home.collections.byScent}
              </p>
              <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0 md:gap-3.5">
                {SCENT_PROFILE_SLUGS.map((profile) => (
                  <li key={profile}>
                    <LocaleLink
                      href={`/collections/${profile}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-ground-accent/40 px-4.5 text-[13px] text-ground no-underline transition-colors duration-300 ease-luxury-bezier hover:border-ground-accent hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent md:px-5.5"
                    >
                      {dict.collections.scentProfiles[profile].name}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </section>
      ) : null,

    essences: (
      <section className={`ground-ivory ${SECTION}`}>
        <div className={WRAP}>
          <BandHeader
            eyebrow={t("essences", "eyebrow", dict.home.essences.eyebrow)}
            heading={t("essences", "heading", dict.home.essences.heading)}
            action={
              <LocaleLink href="/collections/best-sellers" className={TEXT_LINK}>
                {dict.home.essences.viewAll}
              </LocaleLink>
            }
          />
          {products.length > 0 ? (
            <ul className="m-0 grid list-none grid-cols-2 gap-x-3.5 gap-y-10 p-0 md:grid-cols-4 md:gap-x-[clamp(20px,2.2vw,32px)] md:gap-y-14">
              {products.slice(0, 4).map((product, index) => (
                <Reveal as="li" key={product.id} delay={revealStagger(index)}>
                  <ProductCard
                    product={product}
                    locale={locale}
                    sizes="(min-width: 768px) 25vw, 50vw"
                  />
                </Reveal>
              ))}
            </ul>
          ) : (
            <p className={`${LEDE} py-10 text-center`}>{dict.home.essences.empty}</p>
          )}
        </div>
      </section>
    ),

    story: (() => {
      const storyCopy = data.section("story")?.copy ?? {};
      const heading =
        storedCopy(storyCopy, "heading", locale) ??
        `${dict.home.story.headingLine1} ${dict.home.story.headingLine2}`;
      const body2 = t("story", "body2", dict.home.story.body2);

      return (
        <section className={`ground-sand ${SECTION}`}>
          <div className={`${WRAP} grid items-center gap-10 md:grid-cols-2 md:gap-[clamp(48px,7vw,120px)]`}>
            <Reveal className="relative aspect-4/3 overflow-hidden rounded-[2px] bg-ink md:aspect-4/5">
              <Image
                src={
                  storyCopy.imageUrl ??
                  "https://images.unsplash.com/photo-1678287714479-adaa0cfbe6c6?w=1200&h=1500&fit=crop&auto=format"
                }
                alt={t("story", "imageAlt", dict.home.story.imageAlt)}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </Reveal>
            <Reveal className="max-w-125">
              <p className={`${EYEBROW} mb-4 md:mb-7`}>
                {t("story", "eyebrow", dict.home.story.eyebrow)}
              </p>
              <h2 className="font-heading text-[28px] font-normal leading-[1.18] text-ground md:text-[clamp(32px,3.8vw,54px)] md:leading-[1.12]">
                {heading}
              </h2>
              <div aria-hidden="true" className="my-6 h-px w-14 bg-gold md:my-11" />
              <p className={`${LEDE} md:leading-[1.9]`}>
                {t("story", "body1", dict.home.story.body1)}
              </p>
              {body2 ? (
                <p className={`${LEDE} mt-6 hidden md:block md:leading-[1.9]`}>{body2}</p>
              ) : null}
              <div className="mt-8 md:mt-13">
                <LocaleLink href="/heritage" className={`${BUTTON_OUTLINE} max-md:hidden`}>
                  {t("story", "ctaLabel", dict.home.story.cta)}
                </LocaleLink>
                <LocaleLink href="/heritage" className={`${TEXT_LINK} md:hidden`}>
                  {t("story", "ctaLabel", dict.home.story.cta)}
                </LocaleLink>
              </div>
            </Reveal>
          </div>
        </section>
      );
    })(),

    craft:
      craftPillars.length > 0 ? (
        <section className={`ground-ivory border-t border-ground-border ${SECTION}`}>
          <div className={WRAP}>
            <CentredHeader
              eyebrow={t("craft", "eyebrow", dict.home.craft.eyebrow)}
              heading={t("craft", "heading", dict.home.craft.heading)}
              intro={t("craft", "intro", dict.home.craft.lede)}
            />
            <ol className="m-0 grid list-none border-t border-ground-border p-0 sm:grid-cols-2 lg:grid-cols-4">
              {craftPillars.map((pillar, index) => (
                <Reveal
                  as="li"
                  key={pillar.id}
                  delay={revealStagger(index)}
                  className="grid grid-cols-[44px_minmax(0,1fr)] border-b border-ground-border py-6 sm:block sm:border-s sm:py-12 sm:pe-9 sm:ps-9 sm:odd:border-s-0 sm:odd:ps-0 lg:border-b-0 lg:odd:border-s lg:odd:ps-9 lg:first:border-s-0 lg:first:ps-0"
                >
                  <p className="m-0 pt-0.5 font-heading text-[11px] tracking-[0.2em] text-ground-accent md:text-xs">
                    {pillar.number}
                  </p>
                  <div {...island}>
                    <h3 className="m-0 font-heading text-base font-normal tracking-[0.04em] text-ground sm:mt-10 sm:mb-3.5 md:text-[19px]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 mb-0 text-[13px] leading-[1.7] text-ground-muted sm:mt-0 md:text-sm md:leading-[1.8]">
                      {pillar.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ol>
            <Reveal className="mt-10 text-center md:mt-[clamp(56px,6vw,88px)]">
              <LocaleLink href="/craftsmanship" className={TEXT_LINK}>
                {dict.home.craft.cta}
              </LocaleLink>
            </Reveal>
          </div>
        </section>
      ) : null,

    featured: newArrivalHasContent
      ? (() => {
          const media =
            newArrival.mediaType === "FILM" && newArrival.videoUrl ? (
              <InViewVideo
                src={newArrival.videoUrl}
                poster={newArrival.imageUrl ?? featuredImage?.url}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : newArrival.mediaType === "IMAGE" && newArrival.imageUrl ? (
              <Image
                src={newArrival.imageUrl}
                alt={newArrival.imageAlt ?? ""}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            ) : featuredImage ? (
              <Image
                src={featuredImage.url}
                alt={featuredImage.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            ) : null;

          const notes = featuredProduct
            ? (
                [
                  ["top", featuredProduct.topNotes],
                  ["heart", featuredProduct.heartNotes],
                  ["base", featuredProduct.baseNotes],
                ] as const
              ).filter(([, list]) => list.length > 0)
            : [];

          return (
            <section className={`ground-ivory ${SECTION}`}>
              <div className={`${WRAP} grid items-center gap-10 md:grid-cols-2 md:gap-[clamp(48px,7vw,120px)]`}>
                <Reveal className="max-w-125">
                  {newArrival.showEyebrow ? (
                    <p
                      {...(newArrival.eyebrow && !newArrival.localized.eyebrow ? island : {})}
                      className={`${EYEBROW} mb-4 md:mb-7`}
                    >
                      {newArrival.eyebrow ?? dict.home.featured.eyebrow}
                    </p>
                  ) : null}
                  {newArrival.showTitle && newArrival.title ? (
                    <h2
                      {...(newArrival.localized.title ? {} : island)}
                      className="font-heading text-[38px] font-normal uppercase leading-none text-ground md:text-[clamp(40px,5.4vw,80px)] md:tracking-[0.02em]"
                    >
                      {newArrival.title}
                    </h2>
                  ) : null}
                  {featuredProduct?.subtitle ? (
                    <p className="mt-3.5 font-heading text-xs uppercase tracking-[0.16em] text-ground-muted md:mt-5.5 md:text-sm md:tracking-[0.18em]">
                      {featuredProduct.subtitle}
                    </p>
                  ) : null}
                  {newArrival.showDescription && newArrival.description ? (
                    <p
                      {...(newArrival.localized.description ? {} : island)}
                      className={`${LEDE} mt-6 line-clamp-4 md:mt-8`}
                    >
                      {newArrival.description}
                    </p>
                  ) : null}
                  {notes.length > 0 ? (
                    <dl className="mt-8 grid grid-cols-[72px_minmax(0,1fr)] gap-y-3.5 border-t border-ground-border pt-6 text-sm md:mt-13 md:grid-cols-[96px_minmax(0,1fr)] md:gap-y-4.5 md:pt-8 md:text-[15px]">
                      {notes.map(([tier, list]) => (
                        <Fragment key={tier}>
                          <dt className="pt-0.5 font-heading text-[9px] uppercase tracking-[0.24em] text-ground-subtle md:text-[10px] md:tracking-[0.26em]">
                            {dict.newArrival.notes[tier]}
                          </dt>
                          <dd className="m-0 text-ground" {...island}>
                            {list.join(", ")}
                          </dd>
                        </Fragment>
                      ))}
                    </dl>
                  ) : null}
                  {newArrival.showCta && newArrival.ctaHref ? (
                    <div className="mt-9 md:mt-13">
                      <LocaleLink href={newArrival.ctaHref} className={BUTTON_PRIMARY}>
                        {newArrival.ctaLabel ??
                          interpolate(dict.home.featured.cta, {
                            name: featuredProduct?.name ?? "",
                          })}
                      </LocaleLink>
                    </div>
                  ) : null}
                </Reveal>
                {media ? (
                  <Reveal className="relative order-first aspect-4/5 overflow-hidden rounded-[2px] bg-sand md:order-none">
                    {media}
                  </Reveal>
                ) : null}
              </div>
            </section>
          );
        })()
      : null,

    ingredients:
      ingredients.length > 0 ? (
        <section className={`ground-sand ${SECTION}`}>
          <div className={WRAP}>
            <BandHeader
              eyebrow={t("ingredients", "eyebrow", dict.home.ingredients.eyebrow)}
              heading={t("ingredients", "heading", dict.home.ingredients.heading)}
              action={
                <LocaleLink href="/ingredients" className={TEXT_LINK}>
                  {dict.home.ingredients.viewAll}
                </LocaleLink>
              }
            />
          </div>
          <ul className="khem-scroll-track m-0 flex list-none snap-x snap-mandatory scroll-px-6 gap-3.5 overflow-x-auto overflow-y-hidden px-6 pb-1 md:mx-auto md:grid md:max-w-[1280px] md:grid-cols-3 md:gap-5 md:overflow-visible md:px-[clamp(20px,5vw,72px)] lg:grid-cols-5">
            {ingredients.slice(0, 5).map((ingredient, index) => (
              <Reveal
                as="li"
                key={ingredient.id}
                delay={revealStagger(index)}
                className="w-42 flex-none snap-start md:w-auto"
              >
                <LocaleLink
                  href={`/ingredients?ingredient=${ingredient.slug}`}
                  className="group block text-ground no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ground-accent"
                >
                  <div className="relative aspect-2/3 overflow-hidden rounded-[2px] bg-ink">
                    <Image
                      src={ingredient.image.url}
                      alt={ingredient.image.alt}
                      fill
                      sizes="(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 168px"
                      className={ZOOM}
                    />
                  </div>
                  <h3 className="mt-3.5 mb-1 font-heading text-[15px] font-normal md:mt-5.5 md:mb-1.5 md:text-[17px]">
                    {ingredient.name}
                  </h3>
                  <p className="m-0 text-xs text-ground-muted md:text-[13px]">
                    {interpolate(dict.home.ingredients.from, { origin: ingredient.origin })}
                  </p>
                </LocaleLink>
              </Reveal>
            ))}
          </ul>
        </section>
      ) : null,

    journal:
      articles.length > 0 ? (
        <section className={`ground-ivory ${SECTION}`}>
          <div className={WRAP}>
            <BandHeader
              eyebrow={t("journal", "eyebrow", dict.home.journal.eyebrow)}
              heading={t("journal", "heading", dict.home.journal.heading)}
              action={
                <LocaleLink href="/journal" className={`${TEXT_LINK} max-md:hidden`}>
                  {dict.home.journal.cta}
                </LocaleLink>
              }
            />
            <ul className="m-0 grid list-none gap-10 p-0 md:grid-cols-3 md:gap-[clamp(24px,3vw,48px)]">
              {articles.slice(0, 3).map((article, index) => (
                <Reveal
                  as="li"
                  key={article.id}
                  delay={revealStagger(index)}
                  className={index > 0 ? "max-md:hidden" : ""}
                >
                  <LocaleLink
                    href={`/journal/${article.slug}`}
                    className="flex h-full flex-col border-t border-ink pt-7 text-ground no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ground-accent md:pt-10"
                  >
                    <p className="m-0 flex justify-between gap-4 text-[10px] uppercase tracking-[0.18em] text-ground-accent md:text-[11px]">
                      <span>{article.categoryLabel}</span>
                      <span className="text-ground-subtle">
                        {formatArticleDate(article.publishedAt, locale)}
                      </span>
                    </p>
                    <h3 className="mt-5 mb-3 font-heading text-xl font-normal leading-[1.35] md:mt-8 md:mb-4.5 md:text-[23px]">
                      {article.title}
                    </h3>
                    <p className="m-0 text-sm leading-[1.75] text-ground-muted md:mb-8 md:text-[15px] md:leading-[1.8]">
                      {article.excerpt}
                    </p>
                    <span className="mt-auto hidden font-heading text-[11px] uppercase tracking-[0.22em] md:inline">
                      {dict.home.editorial.read} {arrow}
                    </span>
                  </LocaleLink>
                </Reveal>
              ))}
            </ul>
            <div className="mt-8 md:hidden">
              <LocaleLink href="/journal" className={TEXT_LINK}>
                {dict.home.journal.cta}
              </LocaleLink>
            </div>
          </div>
        </section>
      ) : null,

    testimonials:
      testimonials.length > 0 ? (
        <section className={`ground-stone border-t border-ground-border bg-ground-bg ${SECTION}`}>
          <div className={`${WRAP} max-w-240 text-center`}>
            <div aria-hidden="true" className="mx-auto mb-9 h-px w-10 bg-gold md:mb-14 md:w-12" />
            <div {...island}>
              <TestimonialCarousel testimonials={testimonials} variant="editorial" />
            </div>
          </div>
        </section>
      ) : null,

    newsletter: (
      <section className={`ground-sand ${SECTION}`}>
        <Reveal className={`${WRAP} max-w-180 text-center`}>
          <Image
            src={emblem}
            alt=""
            className="mx-auto mb-7 h-13 w-auto md:mb-10 md:h-16"
          />
          <p className={`${EYEBROW} mb-4 md:mb-6`}>
            {t("newsletter", "eyebrow", dict.home.newsletter.eyebrow)}
          </p>
          <h2 className="font-heading text-[28px] font-normal leading-[1.15] text-ground md:text-[clamp(32px,3.8vw,52px)] md:leading-[1.1]">
            {t("newsletter", "heading", dict.home.newsletter.heading)}
          </h2>
          <p className={`${LEDE} mx-auto mt-4.5 max-w-120 md:mt-7`}>
            {t("newsletter", "intro", dict.home.newsletter.lede)}
          </p>
          <div className="mx-auto mt-9 max-w-130 md:mt-13">
            <NewsletterForm />
          </div>
        </Reveal>
      </section>
    ),
  };

  return (
    <div className="min-h-screen">
      {/*
        Editorial always opens on ivory: its first screen is copy beside a
        framed picture, never a full-bleed photograph under the header.
      */}
      <NavGround ground="ivory" />
      {/* With the hero hidden there is still exactly one page heading. */}
      {sections.some((section) => section.key === "hero") ? null : (
        <h1 className="sr-only">{dict.home.hero.tagline}</h1>
      )}
      {/* One full-screen panel per section, slid over the last as you go. */}
      <EditorialStack>
        {sections.map((section) =>
          bands[section.key] ? (
            <Fragment key={section.key}>{bands[section.key]}</Fragment>
          ) : null,
        )}
      </EditorialStack>
    </div>
  );
}
