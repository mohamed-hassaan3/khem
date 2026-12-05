import IngredientPoster from "@/src/components/collections/IngredientPoster";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import { interpolate } from "@/src/lib/i18n/interpolate";
import type { Ingredient } from "@/src/types/content";

/** The page's materials as a rail of posters — Server Component; hidden when empty. */
export default function PosterWall({
  posters,
  tone,
  copy,
}: {
  posters: readonly Ingredient[];
  tone: EditionTone;
  copy: { eyebrow: string; title: string; kicker: string; open: string };
}) {
  if (posters.length === 0) return null;
  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-16 text-ground md:py-24`}>
      <div className={`mx-auto mb-8 max-w-350 md:mb-12 ${GUTTER}`}>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2 className="mt-3 font-heading text-[clamp(1.9rem,4vw,3.6rem)] font-normal leading-tight">{copy.title}</h2>
      </div>
      <ul
        className={`khem-scroll-track m-0 flex list-none snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto p-0 pb-2 sm:scroll-px-6 md:gap-4 md:scroll-px-10 lg:scroll-px-12 xl:scroll-px-16 ${GUTTER} lg:mx-auto lg:max-w-[calc(87.5rem+6rem)]`}
      >
        {posters.map((ingredient) => (
          <li key={ingredient.id} className="w-[64%] shrink-0 snap-start sm:w-[38%] lg:w-[calc((100%-3rem)/4)]">
            <IngredientPoster
              ingredient={ingredient}
              kicker={copy.kicker}
              label={interpolate(copy.open, { name: ingredient.name })}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 38vw, 64vw"
              className="aspect-3/4"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
