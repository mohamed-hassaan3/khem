import Image from "next/image";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import { INGREDIENT_PARAM } from "@/src/components/ingredients/ingredient-param";
import type { Ingredient } from "@/src/types/content";

/**
 * A material as a poster — Server Component. Stands in a product grid like a
 * plate in a book, or in a `<PosterWall>` rail. The ingredient's own library
 * photograph, its name, Latin name and origin; it opens the material on
 * `/ingredients`.
 */
export default function IngredientPoster({
  ingredient,
  kicker,
  label,
  sizes,
  className = "h-full min-h-60",
}: {
  ingredient: Ingredient;
  kicker: string;
  /** Accessible name of the link ("Discover Frankincense"). */
  label: string;
  sizes: string;
  className?: string;
}) {
  return (
    <LocaleLink
      href={`/ingredients?${INGREDIENT_PARAM}=${encodeURIComponent(ingredient.slug)}`}
      aria-label={label}
      className={`group relative flex flex-col justify-end overflow-hidden rounded-md bg-background p-4 text-ivory no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:p-5 ${className}`}
    >
      <Image
        src={ingredient.image.url}
        alt=""
        fill
        sizes={sizes}
        loading="lazy"
        className="object-cover transition-transform duration-[1600ms] ease-luxury-bezier group-hover:scale-105 motion-reduce:transition-none"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-2 border border-ivory/25" />
      <span className="relative grid gap-1">
        <span className="text-[9px] uppercase tracking-[0.26em] text-gold-soft">{kicker}</span>
        <span dir="auto" className="font-heading text-lg leading-tight tracking-[0.06em] sm:text-2xl">
          {ingredient.name}
        </span>
        {ingredient.latinName ? (
          <span dir="ltr" className="text-[12px] italic text-ivory/75 sm:text-[13px]">
            {ingredient.latinName}
          </span>
        ) : null}
        {ingredient.origin ? (
          <span dir="auto" className="text-[10px] uppercase tracking-[0.18em] text-ivory/60">
            {ingredient.origin}
          </span>
        ) : null}
      </span>
    </LocaleLink>
  );
}
