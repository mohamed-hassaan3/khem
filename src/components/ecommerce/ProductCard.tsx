import Image from "next/image";

import AddToBagButton from "@/src/components/ecommerce/AddToBagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import ProductFlag from "@/src/components/ecommerce/ProductFlag";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import MatchLine from "@/src/components/search/MatchLine";
import { productFlag } from "@/src/lib/facets";
import { formatVolume } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import {
  FAMILY_DOT_CLASS,
  FRONT_FAMILY_LIMIT,
  cardKicker,
  cardPyramid,
  showsEpigraphOnFront,
} from "@/src/lib/product-card";
import { isScentItem } from "@/src/lib/product-types";
import { productHref } from "@/src/lib/routes";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";
import { getPerfumePyramids } from "@/src/services/products";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * Product card v2 — Server Component (`prompts/pdp-materials-story.md`,
 * Stage C). Every grid of products renders this: the collection pages, Body
 * Care, search, the related rail and the home bands.
 *
 * Takes the narrow `ProductCardData` projection rather than a full `Product`, so
 * the list query never has to over-select. Kind-agnostic: the link comes from
 * `productHref()`, so a mist opens `/ritual/…` and a set its own page.
 *
 * ## Under the photograph, in buying order
 *
 * 1. **Kicker** — what it is: the collection, or the type for mists and sets
 *    (`cardKicker()`), so three products called Onyx Night stay apart.
 * 2. **Name** — on its own line, never sharing it with the price.
 * 3. **Up to two scent families**, each with its colour dot, on one line.
 * 4. **The product's own line** — in Noir only (`showsEpigraphOnFront()`).
 * 5. **Price · size**, pushed to the bottom by `mt-auto`, so the price lines
 *    align across a row however many lines sit above them.
 *
 * ## The turn
 *
 * Every card turns. A frosted round button on the photograph flips it to an
 * obsidian back: the kicker alone, the product's line, the notes pyramid (a
 * mist without its own borrows its namesake perfume's — `cardPyramid()`; a
 * product with none shows its description), all its families, and "Natural
 * oils · Grasse"
 * for anything that is a scent. The button is plain server HTML; the one
 * shared `<CardTurnController>` in the layout handles every card, so the turn
 * adds no client component per card. The back is `aria-hidden` and `inert`
 * until turned. Motion and stacking notes are with the CSS (`.turn-flip`).
 *
 * ## An article with a stretched link, not one big anchor
 *
 * The card is an `<article>`; the link is an absolutely-positioned overlay
 * (`z-1`). The turn (`z-3`) and add (`z-2`) controls sit above it as their own
 * targets, so "add to bag must not navigate" holds structurally, with no event
 * to stop. The flip itself stays beneath the overlay, so the photograph and
 * the back both still open the product.
 */

export interface ProductCardProps {
  product: ProductCardData;
  locale: Locale;
  /** Drives the `sizes` hint; the grid is 2 → 3 → 4 columns. */
  sizes?: string;
  /**
   * Search results only, and only in meaning-based mode: the notes this
   * product really contains that are closest to the query
   * (`search_match_notes()`, 0076), as a "Matches · …" line under the
   * families. Every other caller omits it.
   */
  matchNotes?: readonly string[];
  /**
   * The photograph frame's size, replacing its 3:4 proportion — for a layout
   * that sizes cards by the screen's *height* (the Editorial home page's
   * one-screen Best Sellers). The photograph crops to fill it.
   */
  imageFrameClassName?: string;
}

/*
 * Matched to the grid the card is actually rendered into: 2 columns, then 3
 * from `md`, then 4 from `lg`, inside a container that caps at `max-w-350`
 * (1400px). The final entry is a fixed 350px because past 1400px the container
 * stops growing and a `vw` unit would keep over-fetching.
 */
const DEFAULT_SIZES =
  "(min-width: 1400px) 350px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

const TIERS = ["TOP", "HEART", "BASE"] as const;

export default async function ProductCard({
  product,
  locale,
  sizes = DEFAULT_SIZES,
  matchNotes,
  imageFrameClassName,
}: ProductCardProps) {
  const dict = await getDictionary(locale);
  const copy = dict.collections.card;

  const flag = productFlag(product);
  const isSoldOut = product.inventory === 0;
  const volume = formatVolume(product.volumeMl);
  const kicker = cardKicker(product, dict.product);
  const frontFamilies = product.scentProfiles.slice(0, FRONT_FAMILY_LIMIT);
  const familyName = (slug: ScentProfileSlug) => dict.collections.scentProfiles[slug].name;

  /*
   * A mist with no notes of its own borrows its namesake perfume's pyramid
   * (`cardPyramid()`). The lookup is one request-cached query, and is only
   * made when a card actually needs it.
   */
  const needsAccord =
    (product.productType === "BODY_MIST" || product.productType === "HAIR_MIST") &&
    product.topNotes.length + product.heartNotes.length + product.baseNotes.length === 0;
  const pyramid = cardPyramid(
    product,
    needsAccord ? await getPerfumePyramids(locale) : new Map(),
  );
  const tierNotes = {
    TOP: pyramid?.top ?? [],
    HEART: pyramid?.heart ?? [],
    BASE: pyramid?.base ?? [],
  } as const;
  const hasNotes = TIERS.some((tier) => tierNotes[tier].length > 0);
  const isScent = isScentItem(product);

  return (
    <article data-turn-card className="img-zoom group relative flex h-full flex-col">
      {/* The stage: the flip, plus the two controls that do not turn with it. */}
      <div
        className={`relative ${imageFrameClassName ?? "aspect-3/4"} overflow-hidden rounded-md bg-(--card-bg)`}
      >
        <div className="turn-flip">
          {/* ── Front: the photograph ── */}
          <div className={`turn-face ${isSoldOut ? "opacity-55 grayscale-[0.35]" : ""}`}>
            {/*
              One flag, in this order: sold out, the campaign's label, the
              house's own badge, then the derived facet.
            */}
            {isSoldOut ? (
              <ProductFlag label={dict.product.soldOut} locale={locale} tone="muted" />
            ) : product.promotion ? (
              <ProductFlag
                label={product.promotion.label ?? ""}
                detail={product.promotion.percentOff > 0 ? `−${product.promotion.percentOff}%` : undefined}
                locale={locale}
                tone="campaign"
              />
            ) : product.badge ? (
              <ProductFlag label={product.badge} locale={locale} island />
            ) : flag ? (
              <ProductFlag label={dict.collections.facets[flag]} locale={locale} />
            ) : null}

            <Image
              src={product.primaryImage.url}
              alt={product.primaryImage.alt}
              fill
              sizes={sizes}
              className={`object-cover transition-[opacity,transform] duration-700 ease-luxury-bezier motion-reduce:transition-none ${
                product.hoverImage ? "group-hover:opacity-0" : ""
              }`}
            />
            {product.hoverImage ? (
              <Image
                src={product.hoverImage.url}
                alt=""
                aria-hidden="true"
                fill
                sizes={sizes}
                className="object-cover opacity-0 transition-opacity duration-700 ease-luxury-bezier group-hover:opacity-100 motion-reduce:transition-none"
              />
            ) : null}
          </div>

          {/* ── Back: the formula ── */}
          <div
            data-turn-back
            aria-hidden="true"
            inert
            className="turn-face turn-back flex flex-col gap-1.5 bg-background p-3 text-ivory *:shrink-0 sm:gap-2.5 sm:p-4"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 border border-gold-soft/40"
            />
            <p
              dir="auto"
              className="truncate pe-8 text-[8.5px] uppercase tracking-[0.2em] text-gold-soft sm:text-[9px] sm:tracking-[0.24em]"
            >
              {kicker}
            </p>
            {product.subtitle ? (
              <p
                dir="auto"
                className="line-clamp-1 pe-6 text-[13px] italic leading-snug text-ivory/85 sm:line-clamp-2 sm:pe-0 sm:text-base"
              >
                {product.subtitle}
              </p>
            ) : null}

            {hasNotes ? (
              <dl className="border-t border-white/12">
                {TIERS.filter((tier) => tierNotes[tier].length > 0).map((tier) => (
                  <div key={tier} className="border-b border-white/12 py-1 sm:py-2">
                    <dt className="text-[8px] uppercase tracking-[0.24em] text-gold-soft sm:text-[8.5px]">
                      {dict.productStory.tierShort[tier]}
                    </dt>
                    <dd
                      dir="auto"
                      className="mt-0.5 line-clamp-1 text-[10.5px] leading-snug sm:line-clamp-2 sm:text-[11.5px]"
                    >
                      {tierNotes[tier].join(" · ")}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : product.description ? (
              <p
                dir="auto"
                className="line-clamp-3 text-[11px] leading-relaxed text-ivory/75 sm:line-clamp-4 sm:text-[12.5px]"
              >
                {product.description}
              </p>
            ) : null}

            <div className="mt-auto flex flex-col gap-1.5 sm:gap-2">
              {product.scentProfiles.length > 0 ? (
                <ul
                  aria-label={copy.families}
                  className="flex flex-wrap gap-x-2.5 gap-y-1 sm:gap-1"
                >
                  {product.scentProfiles.map((slug) => (
                    <li
                      key={slug}
                      className="inline-flex items-center gap-1.5 text-[8px] uppercase tracking-[0.16em] text-gold-soft sm:border sm:border-white/12 sm:px-1.5 sm:py-[3px] sm:text-[8.5px] sm:tracking-[0.2em]"
                    >
                      <span aria-hidden="true" className={`size-[5px] rounded-full ${FAMILY_DOT_CLASS[slug]}`} />
                      {familyName(slug)}
                    </li>
                  ))}
                </ul>
              ) : null}
              {isScent ? (
                /*
                  On a phone's half-width card, four or five families wrap to a
                  third row; the house line, the same on every card, yields.
                */
                <p
                  className={`text-[8px] uppercase tracking-[0.22em] text-ivory/55 sm:block sm:text-[8.5px] ${
                    product.scentProfiles.length > 3 ? "hidden" : ""
                  }`}
                >
                  {copy.naturalOils}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/*
          Add to bag. A round "+" on touch screens; on a device that can hover,
          from `md`, a small "Add +" pill that rises into view on hover or
          keyboard focus — the frame's `overflow-hidden` clips it until then.
          Gone while the card is turned. Sold out: no control; the flag says it.
        */}
        {isSoldOut ? null : (
          <span
            data-turn-front
            className="absolute bottom-0.5 end-0.5 z-2 transition-[transform,opacity] duration-700 ease-luxury-bezier group-data-turned:pointer-events-none group-data-turned:opacity-0 motion-reduce:transition-none sm:bottom-1 sm:end-1 can-hover:md:translate-y-[calc(100%+14px)] can-hover:md:group-hover:translate-y-0 can-hover:md:focus-within:translate-y-0"
          >
            <AddToBagButton
              productId={product.id}
              name={product.name}
              inventory={product.inventory}
              variant="frosted"
            />
          </span>
        )}

        <button
          type="button"
          data-card-turn
          aria-pressed="false"
          aria-label={interpolate(copy.turn, { name: product.name })}
          className="turn-btn group/turn absolute end-0.5 top-0.5 z-3 grid size-11 cursor-pointer place-items-center focus-visible:outline-none sm:end-1 sm:top-1"
        >
          <span className="frost-control grid size-8 place-items-center rounded-full group-hover/turn:bg-ivory/55 group-focus-visible/turn:outline-2 group-focus-visible/turn:outline-offset-2 group-focus-visible/turn:outline-gold">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="turn-icon size-[15px] fill-none stroke-current"
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5" />
            </svg>
          </span>
        </button>
      </div>

      {/* ── Under the photograph ── */}
      <div className="flex min-w-0 flex-1 flex-col gap-[3px] pt-3">
        <p
          dir="auto"
          className="truncate text-[9px] uppercase tracking-[0.16em] text-ground-accent sm:text-[9.5px] sm:tracking-[0.22em]"
        >
          {kicker}
        </p>
        <h3
          {...ltrIsland(locale)}
          className="line-clamp-1 font-heading text-sm font-normal tracking-[0.05em] text-ground sm:text-[15px]"
        >
          {product.name}
        </h3>

        {frontFamilies.length > 0 ? (
          <p className="mt-0.5 flex gap-2.5 overflow-hidden whitespace-nowrap text-[9.5px] uppercase tracking-[0.1em] text-ground-muted sm:text-[10px] sm:tracking-[0.14em]">
            {frontFamilies.map((slug) => (
              <span key={slug} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`size-[5px] shrink-0 rounded-full ${FAMILY_DOT_CLASS[slug]}`} />
                {familyName(slug)}
              </span>
            ))}
          </p>
        ) : null}

        {matchNotes && matchNotes.length > 0 ? (
          <MatchLine
            label={dict.search.ai.matches}
            notes={matchNotes}
            className="line-clamp-2"
          />
        ) : null}

        {showsEpigraphOnFront(product) ? (
          <p dir="auto" className="truncate text-[13px] italic text-ground-muted sm:text-sm">
            {product.subtitle}
          </p>
        ) : null}

        {/*
          One line, never wrapped: sale price, struck list price, volume.
          `mt-auto` pins it to the card's foot so prices align across a row.
        */}
        <p className="mt-auto flex items-baseline gap-x-1 whitespace-nowrap pt-1.5 text-xs text-ground sm:gap-x-1.5">
          <ProductPrice
            priceInCents={product.priceInCents}
            promotion={product.promotion}
            inline
            className="text-xs tabular-nums text-ground sm:text-[13px]"
          />
          {volume === null ? null : (
            <span className="text-[11px] text-ground-muted sm:text-xs">· {volume}</span>
          )}
        </p>
      </div>

      {/*
        The whole card is the link; the controls sit above it. A real `<a>`,
        so the card is one Tab stop and opens in a new tab as expected.
      */}
      <LocaleLink
        href={productHref(product)}
        aria-label={product.name}
        className="absolute inset-0 z-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      />
    </article>
  );
}
