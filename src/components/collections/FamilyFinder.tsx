import Image from "next/image";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import type { FamilyPortrait } from "@/src/services/collections";

/**
 * The five scent families as round portraits — Server Component. A second way
 * in for the visitor who knows what they like but not the names; on a family
 * page it is the switcher, with the current family marked.
 */
export default function FamilyFinder({
  families,
  current = null,
  tone,
  eyebrow,
  title,
}: {
  families: readonly FamilyPortrait[];
  current?: string | null;
  tone: EditionTone;
  eyebrow: string;
  title: string | null;
}) {
  if (families.length === 0) return null;
  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-12 text-ground md:py-20 ${GUTTER}`}>
      <div className="mx-auto max-w-350">
        <p className="eyebrow text-center">{eyebrow}</p>
        {title ? (
          <h2 className="mt-3 text-center font-heading text-[clamp(1.6rem,3.4vw,2.8rem)] font-normal leading-tight">{title}</h2>
        ) : null}
        <ul className="khem-scroll-track m-0 mt-8 flex list-none justify-start gap-5 overflow-x-auto p-0 pb-2 md:mt-12 md:justify-center md:gap-10">
          {families.map((family) => {
            const isCurrent = family.slug === current;
            return (
              <li key={family.slug} className="shrink-0">
                <LocaleLink
                  href={`/collections/${family.slug}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className="group grid justify-items-center gap-3 no-underline focus-visible:outline-none"
                >
                  <span
                    className={`relative block size-22 overflow-hidden rounded-full ring-1 ring-offset-4 ring-offset-(--color-ground-bg) transition-[box-shadow] duration-500 ease-out group-focus-visible:ring-2 group-focus-visible:ring-gold md:size-32 ${
                      isCurrent ? "ring-ground-accent" : "ring-ground-border group-hover:ring-ground-accent/60"
                    }`}
                  >
                    <Image
                      src={family.imageUrl}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 128px, 88px"
                      loading="lazy"
                      className="object-cover transition-transform duration-[1600ms] ease-luxury-bezier group-hover:scale-110 motion-reduce:transition-none"
                    />
                  </span>
                  <span
                    dir="auto"
                    className={`font-heading text-[12px] uppercase tracking-[0.2em] md:text-[13px] ${
                      isCurrent ? "text-ground-accent" : "text-ground-muted group-hover:text-ground"
                    }`}
                  >
                    {family.name}
                  </span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
