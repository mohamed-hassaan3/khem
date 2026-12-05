import Image from "next/image";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER } from "@/src/components/collections/tone";
import { interpolate } from "@/src/lib/i18n/interpolate";
import type { Collection } from "@/src/types/catalog";

/**
 * A category's collections as large doors — Server Component. Body Care opens
 * on two (Body Mist, Hair Mist); a third collection becomes a third door.
 */
export default function TwoDoors({
  collections,
  enterLabel,
  doorLabel,
}: {
  collections: readonly Collection[];
  /** Accessible name, "Enter {name}". */
  enterLabel: string;
  /** The short visible call, "Enter". */
  doorLabel: string;
}) {
  if (collections.length < 2) return null;
  return (
    <section className={`ground-ivory bg-ground-bg pt-8 md:pt-14 ${GUTTER}`}>
      <ul className="m-0 mx-auto grid max-w-350 list-none grid-cols-2 gap-3 p-0 md:gap-5">
        {collections.map((collection) => (
          <li key={collection.slug}>
            <LocaleLink
              href={`/collections/${collection.slug}`}
              aria-label={interpolate(enterLabel, { name: collection.name })}
              className="group relative flex aspect-4/5 flex-col justify-end overflow-hidden rounded-md p-4 text-ivory no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:aspect-16/10 md:p-8"
            >
              <Image
                src={collection.cardUrl}
                alt={collection.cardAlt}
                fill
                sizes="50vw"
                className="object-cover transition-transform duration-[1600ms] ease-luxury-bezier group-hover:scale-105 motion-reduce:transition-none"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent" />
              <span className="relative grid gap-1.5">
                <span dir="auto" className="font-heading text-2xl leading-none tracking-[0.04em] md:text-5xl">
                  {collection.name}
                </span>
                <span dir="auto" className="hidden max-w-md text-[13px] leading-relaxed text-ivory/80 md:line-clamp-2">
                  {collection.subdescription}
                </span>
                <span className="mt-1 text-[10px] uppercase tracking-[0.26em] text-gold-soft">
                  {doorLabel} <span className="inline-block rtl:rotate-180">→</span>
                </span>
              </span>
            </LocaleLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
