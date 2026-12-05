import Image from "next/image";
import type { ReactNode } from "react";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import type { Collection } from "@/src/types/catalog";

/**
 * One chapter of the catalogue — Server Component. Two shapes:
 *
 * - `band` (the overview): the collection's banner on one side, its first
 *   cards on the other, alternating sides and grounds.
 * - `act` (Fragrances): the banner as a wide plate with the chapter's name,
 *   then the whole shelf beneath it.
 *
 * The overview prints `<ChapterPlate>`s alone (doors, no shelves): its full
 * grid already shows every product, so bands there would show each twice.
 */
export default function ChapterBand({
  collection,
  number,
  tone,
  shape,
  reversed = false,
  enterLabel,
  children,
}: {
  collection: Pick<Collection, "slug" | "name" | "subdescription" | "bannerUrl" | "bannerAlt">;
  /** "Chapter II". */
  number: string;
  tone: EditionTone;
  shape: "band" | "act";
  reversed?: boolean;
  enterLabel: string;
  /** The cards (already rendered). */
  children: ReactNode;
}) {
  const plate = (
    <ChapterPlate collection={collection} number={number} enterLabel={enterLabel} shape={shape === "act" ? "act" : "band"} />
  );

  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-12 text-ground md:py-20 ${GUTTER}`}>
      {shape === "act" ? (
        <div className="mx-auto grid max-w-350 gap-6 md:gap-10">
          {plate}
          {children}
        </div>
      ) : (
        <div className="mx-auto grid max-w-350 gap-6 md:grid-cols-[5fr_7fr] md:gap-10">
          <div className={reversed ? "md:order-2" : ""}>{plate}</div>
          <div>{children}</div>
        </div>
      )}
    </section>
  );
}

/**
 * A chapter's banner as a door — the plate `<ChapterBand>` uses, and the
 * overview's chapter grid on its own. `door` is the overview's 16:10 tile.
 */
export function ChapterPlate({
  collection,
  number,
  enterLabel,
  shape,
}: {
  collection: Pick<Collection, "slug" | "name" | "subdescription" | "bannerUrl" | "bannerAlt">;
  number: string;
  enterLabel: string;
  shape: "band" | "act" | "door";
}) {
  const frame =
    shape === "act"
      ? "aspect-16/9 md:aspect-21/8"
      : shape === "door"
        ? "aspect-4/5 sm:aspect-16/10"
        : "aspect-4/5 md:aspect-auto md:min-h-full";
  return (
    <LocaleLink
      href={`/collections/${collection.slug}`}
      className={`group relative flex flex-col justify-end overflow-hidden rounded-md p-5 text-ivory no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold md:p-10 ${frame}`}
    >
      <Image
        src={collection.bannerUrl}
        alt={collection.bannerAlt}
        fill
        sizes={shape === "act" ? "100vw" : "(min-width: 768px) 45vw, 100vw"}
        loading="lazy"
        className="object-cover transition-transform duration-[1800ms] ease-luxury-bezier group-hover:scale-[1.03] motion-reduce:transition-none"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
      <span className="relative grid gap-2">
        <span className="text-[10px] uppercase tracking-[0.28em] text-gold-soft">{number}</span>
        <span dir="auto" className="font-heading text-[clamp(1.8rem,4.4vw,4.2rem)] leading-none tracking-[0.03em]">
          {collection.name}
        </span>
        {collection.subdescription ? (
          <span dir="auto" className="hidden max-w-lg text-[14px] leading-relaxed text-ivory/80 md:line-clamp-2">
            {collection.subdescription}
          </span>
        ) : null}
        <span className="mt-1 text-[10px] uppercase tracking-[0.26em] text-gold-soft">
          {enterLabel} <span className="inline-block rtl:rotate-180">→</span>
        </span>
      </span>
    </LocaleLink>
  );
}
