import { Fragment, type ReactNode } from "react";
import Image from "next/image";

import NavGround from "@/src/components/NavGround";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import HeroFilm from "@/src/components/home/HeroFilm";
import InViewVideo from "@/src/components/home/InViewVideo";
import NewsletterForm from "@/src/components/home/NewsletterForm";
import TestimonialCarousel from "@/src/components/home/TestimonialCarousel";
import { GALLERY_DEFAULT_BACKDROPS } from "@/src/components/home/gallery/backdrops";
import GalleryPanel, { type GalleryPhoto } from "@/src/components/home/gallery/GalleryPanel";
import SlideStack from "@/src/components/home/gallery/SlideStack";
import type { HomeData } from "@/src/components/home/home-data";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland, readingArrow } from "@/src/lib/i18n/rtl";
import {
  resolveCopy,
  storedCopy,
  type CopyTextField,
  type LandingSectionKey,
} from "@/src/lib/landing-sections";
import { productHref } from "@/src/lib/routes";

/*
 * The Gallery home page (prompts/home-page-gallery-style.md) — it replaced the
 * framed Editorial layout in the `EDITORIAL` slot of the style switch.
 *
 * Every section is one full-screen photograph with its copy over it and one
 * clear way on to the page that owns the content. `SlideStack` slides each over
 * the last; the header stays put (`<NavGround pinned>`).
 *
 * Same data as Classic, from the same `loadHomeData()`, in the same order and
 * with the same sections hidden. The sections that sell something draw the
 * house's own stored photographs — never a generated stand-in; only the four
 * that show no product fall back to the house backdrops in `backdrops.ts`.
 * Every band hides itself when it has nothing to show, as Classic's do.
 */

/** Roman ordinals for the collection chips. */
const ORDINALS = ["I", "II", "III", "IV"] as const;

/* ── Type and controls, from the mock ─────────────────────── */

const EYEBROW =
  "m-0 font-heading text-[10px] uppercase tracking-[0.32em] text-champagne md:text-[11px] md:tracking-[0.34em]";
const EYEBROW_ON_LIGHT =
  "m-0 font-heading text-[10px] uppercase tracking-[0.32em] text-gold-deep md:text-[11px] md:tracking-[0.34em]";
const DISPLAY =
  "m-0 font-heading text-[clamp(36px,6.4vw,88px)] font-normal leading-[1.02] tracking-[0.02em] text-balance";
const H2 =
  "m-0 font-heading text-[clamp(30px,4.6vw,64px)] font-normal leading-[1.06] tracking-[0.02em] text-balance";
const LEDE =
  "m-0 max-w-[46ch] text-[15px] font-light leading-[1.7] text-ivory/85 md:text-base";

const BUTTON =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-[2px] border border-gold-soft bg-ink/20 px-7.5 font-heading text-[11px] uppercase tracking-[0.22em] text-ivory no-underline transition-colors duration-400 ease-luxury-bezier hover:bg-gold-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-soft";
const BUTTON_SOLID =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-[2px] border border-ivory bg-ivory px-7.5 font-heading text-[11px] uppercase tracking-[0.22em] text-ink no-underline transition-colors duration-400 ease-luxury-bezier hover:border-gold-soft hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-soft";
const BUTTON_ON_LIGHT =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-[2px] border border-ink bg-ivory/40 px-7.5 font-heading text-[11px] uppercase tracking-[0.22em] text-ink no-underline transition-colors duration-400 ease-luxury-bezier hover:bg-ink hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink";

/** Each child of a panel's copy rises in turn (globals.css, `.gallery-rise`). */
const RISE = "gallery-rise";

/** A block of copy: the measure the mock sets, eyebrow-to-button. */
function Copy({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`grid w-full gap-4 md:gap-5 ${wide ? "max-w-180" : "max-w-135"}`}>
      {children}
    </div>
  );
}

/** A button's trailing arrow, which follows the reading direction. */
function Arrow({ arrow }: { arrow: string }) {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-400 ease-luxury-bezier group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
    >
      {arrow}
    </span>
  );
}

/* ── The page ──────────────────────────────────────────────── */

export default function GalleryHome({ data }: { data: HomeData }) {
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
  /** The desk's "Backdrop photo" for a section, if one was set. */
  const backdropUrl = (key: LandingSectionKey) => data.section(key)?.copy.imageUrl ?? null;

  const house = GALLERY_DEFAULT_BACKDROPS;

  /* ── First screen ─────────────────────────────────────── */

  /*
   * The hero's own photograph: its first slide, or the film's poster (Gallery
   * plays no film — a still is the lighter first screen). With no media, or
   * "Text only", the heritage hall stands in.
   */
  const heroPhoto: GalleryPhoto =
    heroMedia && hero
      ? hero.mediaType === "VIDEO"
        ? hero.videoPosterUrl
          ? { src: hero.videoPosterUrl, alt: hero.videoAlt ?? dict.home.hero.video }
          : { src: house.heritage.src, alt: "", position: house.heritage.position }
        : hero.slides[0]
          ? { src: hero.slides[0].imageUrl, alt: hero.slides[0].alt, position: "60% 50%" }
          : { src: house.heritage.src, alt: "", position: house.heritage.position }
      : { src: house.heritage.src, alt: "", position: house.heritage.position };

  const headline = hero?.headline ?? dict.home.hero.tagline;
  const heroLede = hero?.description ?? dict.home.editorial.heroLede;
  const buttonLabel = hero?.buttonLabel ?? dict.home.hero.exploreCollections;
  const buttonHref = hero?.buttonHref ?? "/collections/fragrances";
  const strip = (typed("hero", "strip") ?? "")
    .split("·")
    .map((word) => word.trim())
    .filter(Boolean);
  const showsNewArrival =
    sections.some((section) => section.key === "featured") && newArrivalHasContent;

  /* ── Bands ─────────────────────────────────────────────── */

  type Band = { label: string; node: ReactNode; light?: boolean };

  const bands: Record<LandingSectionKey, Band | null> = {
    hero: {
      label: t("hero", "eyebrow", dict.home.editorial.heroEyebrow),
      node: (
        <GalleryPanel
          photo={heroPhoto}
          film={
            heroMedia && hero?.mediaType === "VIDEO" && hero.videoUrl ? (
              <HeroFilm
                url={hero.videoUrl}
                fallbackPosterUrl={hero.videoPosterUrl}
                alt={hero.videoAlt ?? dict.home.hero.video}
              />
            ) : undefined
          }
          tone="start"
          first
          label={headline}
        >
          <Copy>
            <p className={`${EYEBROW} ${RISE}`}>
              {t("hero", "eyebrow", dict.home.editorial.heroEyebrow)}
            </p>
            <h1 className={`${DISPLAY} ${RISE}`}>{headline}</h1>
            <p className={`${LEDE} line-clamp-3 ${RISE}`}>{heroLede}</p>
            <div className={`mt-2 flex flex-wrap gap-3 ${RISE}`}>
              <LocaleLink href={buttonHref} className={`group ${BUTTON_SOLID}`}>
                {buttonLabel} <Arrow arrow={arrow} />
              </LocaleLink>
              {showsNewArrival ? (
                <LocaleLink href="/new-arrival" className={BUTTON}>
                  {dict.home.featured.eyebrow}
                </LocaleLink>
              ) : null}
            </div>
            {strip.length > 0 ? (
              <ul
                className={`m-0 mt-2 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 font-heading text-[10px] uppercase tracking-[0.26em] text-ivory/70 max-md:hidden ${RISE}`}
              >
                {strip.map((word, index) => (
                  <Fragment key={`${word}-${index}`}>
                    {index > 0 ? (
                      <li aria-hidden="true" className="text-gold-soft">
                        ◆
                      </li>
                    ) : null}
                    <li>{word}</li>
                  </Fragment>
                ))}
              </ul>
            ) : null}
          </Copy>
        </GalleryPanel>
      ),
    },

    collections:
      collections.length > 0
        ? (() => {
            const first = collections[0];
            const photo: GalleryPhoto | null = backdropUrl("collections")
              ? { src: backdropUrl("collections") as string, alt: "" }
              : first
                ? { src: first.bannerUrl, alt: first.bannerAlt }
                : null;
            const intro = typed("collections", "intro");
            const label = t("collections", "eyebrow", dict.home.collections.eyebrow);
            return {
              label,
              node: (
                <GalleryPanel photo={photo} tone="bottom" label={label}>
                  <Copy wide>
                    <p className={`${EYEBROW} ${RISE}`}>{label}</p>
                    <h2 className={`${H2} ${RISE}`}>
                      {t("collections", "heading", dict.home.collections.heading)}
                    </h2>
                    {intro ? (
                      <p className={`${LEDE} line-clamp-2 max-md:hidden ${RISE}`}>{intro}</p>
                    ) : null}
                    <ul className={`m-0 flex list-none flex-wrap gap-2.5 p-0 ${RISE}`}>
                      {collections.slice(0, 4).map((collection, index) => (
                        <li key={collection.id}>
                          <LocaleLink
                            href={`/collections/${collection.slug}`}
                            className="inline-flex min-h-11 items-baseline gap-2.5 rounded-[2px] border border-ivory/30 bg-ink/30 px-4.5 py-3 font-heading text-[12px] uppercase tracking-[0.14em] text-ivory no-underline backdrop-blur-sm transition-colors duration-300 ease-luxury-bezier hover:border-gold-soft hover:bg-ink/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft max-lg:backdrop-blur-none md:text-[13px]"
                          >
                            <small className="text-[10px] tracking-[0.2em] text-gold-soft" dir="ltr">
                              {ORDINALS[index] ?? index + 1}
                            </small>
                            {collection.name}
                          </LocaleLink>
                        </li>
                      ))}
                    </ul>
                    <div className={RISE}>
                      <LocaleLink href="/collections" className={`group ${BUTTON}`}>
                        {dict.home.gallery.allCollections} <Arrow arrow={arrow} />
                      </LocaleLink>
                    </div>
                  </Copy>
                </GalleryPanel>
              ),
            };
          })()
        : null,

    essences: (() => {
      const lead = products[0];
      const photo: GalleryPhoto = backdropUrl("essences")
        ? { src: backdropUrl("essences") as string, alt: "" }
        : lead
          ? {
              src: (lead.hoverImage ?? lead.primaryImage).url,
              alt: (lead.hoverImage ?? lead.primaryImage).alt,
            }
          : { src: house.craft.src, alt: "", position: house.craft.position };
      const label = t("essences", "eyebrow", dict.home.essences.eyebrow);
      return {
        label,
        node: (
          <GalleryPanel photo={photo} tone="end" label={label}>
            <Copy wide>
              <p className={`${EYEBROW} ${RISE}`}>{label}</p>
              <h2 className={`${H2} ${RISE}`}>
                {t("essences", "heading", dict.home.essences.heading)}
              </h2>
              {products.length > 0 ? (
                /*
                 * Three real products on a glass strip. Blur only from `lg`:
                 * a backdrop blur over a moving photograph is the most
                 * expensive thing a phone GPU can be asked for.
                 */
                <ul
                  className={`m-0 grid w-full max-w-180 list-none grid-cols-3 gap-2 p-0 md:gap-3.5 [@media(max-height:640px)]:hidden ${RISE}`}
                >
                  {products.slice(0, 3).map((product) => (
                    <li key={product.id} className="min-w-0">
                      <LocaleLink
                        href={productHref(product)}
                        className="group/card grid overflow-hidden rounded-[4px] border border-ivory/15 bg-ink/70 text-start text-ivory no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft lg:bg-ink/35 lg:backdrop-blur-md"
                      >
                        <span className="relative block aspect-4/5 overflow-hidden bg-surface">
                          <Image
                            src={product.primaryImage.url}
                            alt={product.primaryImage.alt}
                            fill
                            sizes="(min-width: 1024px) 230px, 30vw"
                            className="object-cover transition-transform duration-[1200ms] ease-luxury-bezier group-hover/card:scale-105 motion-reduce:transition-none"
                          />
                        </span>
                        <span className="grid gap-1 px-2.5 pt-2 pb-2.5 md:px-3.5 md:pt-3 md:pb-3.5">
                          <span className="truncate font-heading text-[11px] tracking-[0.08em] md:text-sm" {...island}>
                            {product.name}
                          </span>
                          <ProductPrice
                            priceInCents={product.priceInCents}
                            promotion={product.promotion}
                            inline
                            className="text-[11px] text-gold-soft md:text-xs"
                          />
                        </span>
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`${LEDE} ${RISE}`}>{dict.home.essences.empty}</p>
              )}
              <div className={RISE}>
                <LocaleLink href="/collections/best-sellers" className={`group ${BUTTON}`}>
                  {dict.home.essences.viewAll} <Arrow arrow={arrow} />
                </LocaleLink>
              </div>
            </Copy>
          </GalleryPanel>
        ),
      };
    })(),

    featured: newArrivalHasContent
      ? (() => {
          /*
           * New Arrival's own image (or its film's poster), else the featured
           * product's photograph; a desk backdrop overrides both.
           */
          const ownImage =
            newArrival.mediaType === "IMAGE" || newArrival.mediaType === "FILM"
              ? newArrival.imageUrl
              : null;
          const photo: GalleryPhoto = backdropUrl("featured")
            ? { src: backdropUrl("featured") as string, alt: "" }
            : ownImage
              ? { src: ownImage, alt: newArrival.imageAlt ?? "", position: "62% 50%" }
              : featuredImage
                ? { src: featuredImage.url, alt: featuredImage.alt, position: "62% 50%" }
                : // No photograph of its own: the first screen's, rather than
                  // repeating a house backdrop another section already shows.
                  { ...heroPhoto, alt: "" };
          const label = newArrival.eyebrow ?? dict.home.featured.eyebrow;
          const notes = featuredProduct
            ? [
                ...featuredProduct.topNotes.slice(0, 1),
                ...featuredProduct.heartNotes.slice(0, 1),
                ...featuredProduct.baseNotes.slice(0, 1),
              ]
            : [];
          return {
            label,
            node: (
              <GalleryPanel
                photo={photo}
                film={
                  !backdropUrl("featured") &&
                  newArrival.mediaType === "FILM" &&
                  newArrival.videoUrl ? (
                    <InViewVideo
                      src={newArrival.videoUrl}
                      poster={typeof photo.src === "string" ? photo.src : undefined}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : undefined
                }
                tone="start"
                label={label}
              >
                <Copy>
                  {newArrival.showEyebrow ? (
                    <p
                      {...(newArrival.eyebrow && !newArrival.localized.eyebrow ? island : {})}
                      className={`${EYEBROW} ${RISE}`}
                    >
                      {label}
                    </p>
                  ) : null}
                  {newArrival.showTitle && newArrival.title ? (
                    <h2
                      {...(newArrival.localized.title ? {} : island)}
                      className={`${H2} uppercase ${RISE}`}
                    >
                      {newArrival.title}
                    </h2>
                  ) : null}
                  {newArrival.showDescription && newArrival.description ? (
                    <p
                      {...(newArrival.localized.description ? {} : island)}
                      className={`${LEDE} line-clamp-3 ${RISE}`}
                    >
                      {newArrival.description}
                    </p>
                  ) : notes.length > 0 ? (
                    <p
                      className={`m-0 font-heading text-[11px] uppercase tracking-[0.22em] text-ivory/80 ${RISE}`}
                      {...island}
                    >
                      {notes.join(" · ")}
                    </p>
                  ) : null}
                  {newArrival.showCta && newArrival.ctaHref ? (
                    <div className={`mt-2 ${RISE}`}>
                      <LocaleLink href={newArrival.ctaHref} className={`group ${BUTTON_SOLID}`}>
                        {newArrival.ctaLabel ??
                          interpolate(dict.home.featured.cta, {
                            name: featuredProduct?.name ?? "",
                          })}{" "}
                        <Arrow arrow={arrow} />
                      </LocaleLink>
                    </div>
                  ) : null}
                </Copy>
              </GalleryPanel>
            ),
          };
        })()
      : null,

    story: (() => {
      const storyCopy = data.section("story")?.copy ?? {};
      const heading =
        storedCopy(storyCopy, "heading", locale) ??
        `${dict.home.story.headingLine1} ${dict.home.story.headingLine2}`;
      const photo: GalleryPhoto = storyCopy.imageUrl
        ? { src: storyCopy.imageUrl, alt: t("story", "imageAlt", dict.home.story.imageAlt) }
        : { src: house.heritage.src, alt: "", position: house.heritage.position };
      const label = t("story", "eyebrow", dict.home.story.eyebrow);
      return {
        label,
        node: (
          <GalleryPanel photo={photo} tone="bottom" label={label}>
            <Copy>
              <p className={`${EYEBROW} ${RISE}`}>{label}</p>
              <h2 className={`${H2} ${RISE}`}>{heading}</h2>
              <p className={`${LEDE} line-clamp-3 max-md:hidden ${RISE}`}>
                {t("story", "body1", dict.home.story.body1)}
              </p>
              <div className={RISE}>
                <LocaleLink href="/heritage" className={`group ${BUTTON}`}>
                  {t("story", "ctaLabel", dict.home.story.cta)} <Arrow arrow={arrow} />
                </LocaleLink>
              </div>
            </Copy>
          </GalleryPanel>
        ),
      };
    })(),

    craft:
      craftPillars.length > 0
        ? (() => {
            const custom = backdropUrl("craft");
            const photo: GalleryPhoto = custom
              ? { src: custom, alt: "" }
              : { src: house.craft.src, alt: "", position: house.craft.position };
            const label = t("craft", "eyebrow", dict.home.craft.eyebrow);
            return {
              label,
              node: (
                <GalleryPanel photo={photo} tone="start" label={label}>
                  <Copy>
                    <p className={`${EYEBROW} ${RISE}`}>{label}</p>
                    <h2 className={`${H2} ${RISE}`}>
                      {t("craft", "heading", dict.home.craft.heading)}
                    </h2>
                    <p className={`${LEDE} line-clamp-2 max-md:hidden ${RISE}`}>
                      {t("craft", "intro", dict.home.craft.lede)}
                    </p>
                    <ol
                      className={`m-0 grid w-full max-w-140 list-none grid-cols-2 gap-x-8 border-t border-ivory/20 p-0 max-sm:grid-cols-1 [@media(max-height:640px)]:hidden ${RISE}`}
                    >
                      {craftPillars.slice(0, 4).map((pillar) => (
                        <li
                          key={pillar.id}
                          className="flex items-baseline gap-3 border-b border-ivory/20 py-3 font-heading text-[12px] uppercase tracking-[0.14em] md:py-3.5 md:text-[13px]"
                        >
                          <span className="text-[10px] text-gold-soft" dir="ltr">
                            {pillar.number}
                          </span>
                          <span {...island}>{pillar.title}</span>
                        </li>
                      ))}
                    </ol>
                    <div className={RISE}>
                      <LocaleLink href="/craftsmanship" className={`group ${BUTTON}`}>
                        {dict.home.craft.cta} <Arrow arrow={arrow} />
                      </LocaleLink>
                    </div>
                  </Copy>
                </GalleryPanel>
              ),
            };
          })()
        : null,

    ingredients:
      ingredients.length > 0
        ? (() => {
            const custom = backdropUrl("ingredients");
            const photo: GalleryPhoto = custom
              ? { src: custom, alt: "" }
              : { src: house.ingredients.src, alt: "", position: house.ingredients.position };
            const label = t("ingredients", "eyebrow", dict.home.ingredients.eyebrow);
            return {
              label,
              light: true,
              node: (
                <GalleryPanel photo={photo} tone="light" label={label}>
                  <Copy wide>
                    <p className={`${EYEBROW_ON_LIGHT} ${RISE}`}>{label}</p>
                    <h2 className={`${H2} text-ink ${RISE}`}>
                      {t("ingredients", "heading", dict.home.ingredients.heading)}
                    </h2>
                    <ul
                      className={`m-0 flex list-none flex-wrap justify-center gap-x-6 gap-y-1 p-0 md:gap-x-7 ${RISE}`}
                    >
                      {ingredients.slice(0, 5).map((ingredient) => (
                        <li key={ingredient.id}>
                          <LocaleLink
                            href={`/ingredients?ingredient=${ingredient.slug}`}
                            className="group/ing inline-grid min-h-11 justify-items-center py-1.5 text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                          >
                            <b className="border-b border-transparent font-heading text-[15px] font-normal tracking-[0.06em] transition-colors duration-300 ease-luxury-bezier group-hover/ing:border-ink md:text-[17px]">
                              {ingredient.name}
                            </b>
                            <span className="text-[11px] tracking-[0.06em] text-ink-muted">
                              {ingredient.origin}
                            </span>
                          </LocaleLink>
                        </li>
                      ))}
                    </ul>
                    <div className={RISE}>
                      <LocaleLink href="/ingredients" className={`group ${BUTTON_ON_LIGHT}`}>
                        {dict.home.ingredients.viewAll} <Arrow arrow={arrow} />
                      </LocaleLink>
                    </div>
                  </Copy>
                </GalleryPanel>
              ),
            };
          })()
        : null,

    journal:
      articles.length > 0
        ? (() => {
            const custom = backdropUrl("journal");
            const photo: GalleryPhoto = custom
              ? { src: custom, alt: "" }
              : { src: house.journal.src, alt: "", position: house.journal.position };
            const label = t("journal", "eyebrow", dict.home.journal.eyebrow);
            return {
              label,
              node: (
                <GalleryPanel photo={photo} tone="end" label={label}>
                  <Copy>
                    <p className={`${EYEBROW} ${RISE}`}>{label}</p>
                    <h2 className={`${H2} ${RISE}`}>
                      {t("journal", "heading", dict.home.journal.heading)}
                    </h2>
                    <ul className={`m-0 grid w-full list-none border-t border-ivory/25 p-0 ${RISE}`}>
                      {articles.slice(0, 2).map((article, index) => (
                        <li
                          key={article.id}
                          className={`border-b border-ivory/25 ${index > 0 ? "max-md:hidden" : ""}`}
                        >
                          <LocaleLink
                            href={`/journal/${article.slug}`}
                            className="group/art grid gap-1.5 py-4 text-start text-ivory no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
                          >
                            <span className="text-[10px] uppercase tracking-[0.22em] text-gold-soft">
                              {article.categoryLabel}
                            </span>
                            <span className="font-heading text-[17px] leading-[1.35] transition-colors duration-300 ease-luxury-bezier group-hover/art:text-champagne md:text-lg">
                              {article.title}
                            </span>
                          </LocaleLink>
                        </li>
                      ))}
                    </ul>
                    <div className={RISE}>
                      <LocaleLink href="/journal" className={`group ${BUTTON}`}>
                        {dict.home.journal.cta} <Arrow arrow={arrow} />
                      </LocaleLink>
                    </div>
                  </Copy>
                </GalleryPanel>
              ),
            };
          })()
        : null,

    testimonials:
      testimonials.length > 0
        ? {
            label: dict.home.gallery.voices,
            node: (
              <GalleryPanel
                photo={{ ...heroPhoto, alt: "" }}
                tone="deep"
                label={dict.home.gallery.voices}
              >
                <div className={`w-full max-w-240 ${RISE}`} {...island}>
                  <div aria-hidden="true" className="mx-auto mb-9 h-px w-12 bg-gold-soft md:mb-12" />
                  <TestimonialCarousel testimonials={testimonials} variant="editorial" />
                </div>
              </GalleryPanel>
            ),
          }
        : null,

    newsletter: (() => {
      const custom = backdropUrl("newsletter");
      const photo: GalleryPhoto = custom
        ? { src: custom, alt: "" }
        : { src: house.ingredients.src, alt: "", position: house.ingredients.position };
      const label = t("newsletter", "eyebrow", dict.home.newsletter.eyebrow);
      return {
        label,
        node: (
          <GalleryPanel photo={photo} tone="deep" label={label}>
            <Copy wide>
              <p className={`${EYEBROW} ${RISE}`}>{label}</p>
              <h2 className={`${H2} ${RISE}`}>
                {t("newsletter", "heading", dict.home.newsletter.heading)}
              </h2>
              <p className={`${LEDE} mx-auto ${RISE}`}>
                {t("newsletter", "intro", dict.home.newsletter.lede)}
              </p>
              <div className={`mx-auto mt-2 w-full max-w-130 text-start ${RISE}`}>
                <NewsletterForm />
              </div>
              <div className={RISE}>
                <LocaleLink href="/stockists" className={`group ${BUTTON}`}>
                  {dict.home.gallery.findBoutique} <Arrow arrow={arrow} />
                </LocaleLink>
              </div>
            </Copy>
          </GalleryPanel>
        ),
      };
    })(),
  };

  const shown = sections
    .map((section) => bands[section.key])
    .filter((band): band is Band => band !== null);

  return (
    /*
     * Pulled up under the fixed header: the layout pads every page by
     * `--header-h`, and here the first photograph should run behind the
     * glass bar instead of below it.
     */
    <div className="-mt-[var(--header-h)] bg-ink">
      {/* Dark glass over every photograph, and never hidden on scroll. */}
      <NavGround ground="obsidian" pinned />
      {/* With the hero hidden there is still exactly one page heading. */}
      {sections.some((section) => section.key === "hero") ? null : (
        <h1 className="sr-only">{dict.home.hero.tagline}</h1>
      )}
      <SlideStack
        labels={shown.map((band) => band.label)}
        light={shown.map((band) => band.light === true)}
        railLabel={dict.home.gallery.rail}
      >
        {shown.map((band, index) => (
          <Fragment key={index}>{band.node}</Fragment>
        ))}
      </SlideStack>
    </div>
  );
}
