import "server-only";

import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import {
  resolveNewArrival,
  storedCopy,
  type LandingSection,
  type LandingSectionKey,
} from "@/src/lib/landing-sections";
import {
  getCraftPillars,
  getHero,
  getIngredients,
  getLandingSections,
  getLatestArticles,
  getTestimonials,
} from "@/src/services/content";
import {
  getFeaturedCollections,
  getFeaturedProduct,
  getFeaturedProducts,
} from "@/src/services/products";

/**
 * Everything the home page draws, in either style.
 *
 * One loader for both designs is the point of the style switch: Classic and
 * Editorial read the same rows through the same services, so changing the
 * style can never change *what* the page says — only how it is laid out.
 */
export async function loadHomeData(locale: Locale) {
  /*
   * The page's shape, before its contents.
   *
   * This one read decides which of the eight below are worth making: a band an
   * editor switched off must not cost a query, which is the difference between
   * a CMS and a page that fetches everything and hides some of it.
   */
  const sections = (await getLandingSections()).filter(
    (section) => section.isEnabled,
  );
  const shown = new Set(sections.map((section) => section.key));

  // Fetched after the locale, which decides which language comes back.
  const [
    collections,
    products,
    featuredProduct,
    craftPillars,
    ingredients,
    articles,
    testimonials,
    hero,
    dict,
  ] = await Promise.all([
    shown.has("collections") ? getFeaturedCollections(locale) : [],
    shown.has("essences") ? getFeaturedProducts(locale) : [],
    shown.has("featured") ? getFeaturedProduct(locale) : null,
    shown.has("craft") ? getCraftPillars(locale) : [],
    shown.has("ingredients") ? getIngredients(locale) : [],
    shown.has("journal") ? getLatestArticles(locale) : [],
    shown.has("testimonials") ? getTestimonials(locale) : [],
    shown.has("hero") ? getHero(locale) : null,
    getDictionary(locale),
  ]);

  const byKey = new Map(sections.map((section) => [section.key, section]));

  /** A section's row — enabled ones only; a hidden band has none. */
  function section(key: LandingSectionKey): LandingSection | undefined {
    return byKey.get(key);
  }

  /*
   * Whether the first screen shows its images or film.
   *
   * Two conditions: the house configured media, and the desk has not chosen
   * "Text only" (`settings.showMedia === false` on the hero row), which keeps
   * the media stored but off the page.
   */
  const heroShowsMedia = section("hero")?.settings.showMedia !== false;
  const heroMedia =
    heroShowsMedia &&
    shown.has("hero") &&
    hero !== null &&
    (hero.mediaType === "VIDEO" ? hero.videoUrl !== null : hero.slides.length > 0);

  const featuredNotes = featuredProduct
    ? [
        ...featuredProduct.topNotes,
        ...featuredProduct.heartNotes,
        ...featuredProduct.baseNotes,
      ]
    : [];
  const featuredImage =
    featuredProduct?.images.find((image) => !image.isPrimary) ??
    featuredProduct?.images[0];

  /*
   * The New Arrival band, resolved.
   *
   * Its English overrides live in the section's settings (its own form); the
   * Arabic page reads their `_ar` twins from `settings.copy` and, where none was
   * typed, keeps showing the English override as before — marked `localized:
   * false` so the band still wraps it as an LTR island.
   */
  const featuredSection = section("featured");
  const resolved = resolveNewArrival(featuredSection?.settings ?? {}, featuredProduct);
  const featuredCopy = featuredSection?.copy ?? {};
  const arabic = (field: "eyebrow" | "title" | "description" | "ctaLabel") =>
    locale === "ar" ? storedCopy(featuredCopy, field, "ar") : null;
  const newArrival = {
    ...resolved,
    eyebrow: arabic("eyebrow") ?? resolved.eyebrow,
    title: arabic("title") ?? resolved.title,
    description: arabic("description") ?? resolved.description,
    ctaLabel: arabic("ctaLabel") ?? resolved.ctaLabel,
    localized: {
      eyebrow: arabic("eyebrow") !== null,
      title: arabic("title") !== null,
      description: arabic("description") !== null,
    },
  };

  /*
   * Whether the band has anything to draw — a subject, a backdrop, or a line
   * of copy. Not a visibility control: that is `isEnabled`, honoured above.
   */
  const newArrivalHasContent =
    featuredProduct !== null ||
    (newArrival.mediaType === "IMAGE" && newArrival.imageUrl !== null) ||
    (newArrival.mediaType === "FILM" && newArrival.videoUrl !== null) ||
    (newArrival.showTitle && newArrival.title !== null) ||
    (newArrival.showDescription && newArrival.description !== null);

  return {
    locale,
    dict,
    sections,
    shown,
    section,
    collections,
    products,
    featuredProduct,
    craftPillars,
    ingredients,
    articles,
    testimonials,
    hero,
    heroMedia,
    featuredNotes,
    featuredImage,
    newArrival,
    newArrivalHasContent,
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHomeData>>;
