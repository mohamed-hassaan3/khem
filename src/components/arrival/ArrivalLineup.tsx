import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import BottleStage, { primaryImageOf } from "@/src/components/arrival/BottleStage";
import type { ArrivalEntry } from "@/src/components/arrival/types";
import { GUTTER } from "@/src/components/collections/tone";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { ltrIsland } from "@/src/lib/i18n/rtl";

/**
 * The release at a glance: one numbered tile per new composition, each a jump
 * to its chapter below. On a phone the tiles are a swipeable row; from `md`
 * they are a grid that widens with the release (two tiles today).
 */
const GRID: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
};

export default async function ArrivalLineup({
  entries,
  locale,
  heading,
}: {
  entries: readonly ArrivalEntry[];
  locale: Locale;
  heading: string;
}) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.arrival;
  const island = ltrIsland(locale);
  const grid = GRID[entries.length] ?? "md:grid-cols-2 lg:grid-cols-4";
  // A release of one is a single tile, not a page-wide slab.
  const width = entries.length === 1 ? "md:max-w-md" : "md:max-w-350";

  return (
    <section className="ground-obsidian bg-ground-bg py-16 text-ground md:py-28">
      <div className={`mx-auto max-w-350 ${GUTTER}`}>
        <Reveal className="mb-9 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between md:gap-10">
          <div>
            <p className="eyebrow mb-3 text-ground-accent md:mb-4">{copy.lineupEyebrow}</p>
            <h2 className="font-heading text-3xl font-normal leading-tight md:text-5xl">{heading}</h2>
          </div>
          <p className="max-w-md text-[13px] leading-loose text-ground-muted md:text-sm">{copy.lineupBody}</p>
        </Reveal>
      </div>

      <ol
        className={`m-0 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto p-0 pb-2 [scrollbar-width:none] md:mx-auto md:grid md:snap-none md:gap-4 md:overflow-visible ${GUTTER} ${grid} ${width}`}
      >
        {entries.map((entry, index) => (
          <Reveal
            as="li"
            key={entry.product.id}
            delay={revealStagger(index)}
            className="w-[74%] shrink-0 snap-start sm:w-[46%] md:w-auto"
          >
            <a
              href={`#arrival-${entry.product.slug}`}
              className={`qa-tile group relative flex h-[23rem] flex-col items-center justify-end overflow-hidden border bg-linear-to-b from-surface to-background px-5 pb-6 no-underline md:h-[30rem] ${
                index === 0 ? "border-gold/55" : "border-ground-border"
              }`}
            >
              <span aria-hidden="true" className="absolute start-4 top-3 font-heading text-5xl text-gold/20 md:text-6xl" dir="ltr">
                {String(index + 1).padStart(2, "0")}
              </span>
              {index === 0 ? (
                <span className="absolute end-4 top-5 bg-gold px-2 py-1 text-[9px] uppercase tracking-[0.22em] text-background">
                  {copy.headliner}
                </span>
              ) : null}

              <BottleStage
                cutout={entry.cutout}
                image={primaryImageOf(entry.product.images)}
                size="tile"
                className="mb-8"
                bottleClassName="qa-tile-bottle"
              />

              <span {...island} className="font-heading text-xl tracking-[0.06em] text-ground">
                {entry.product.name}
              </span>
              <span className="mt-2 text-[10px] uppercase tracking-[0.24em] text-ground-muted">
                {[entry.collectionName, entry.product.concentration ? dict.product.concentrations[entry.product.concentration] : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </a>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
