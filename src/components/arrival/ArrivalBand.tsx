import Image from "next/image";

import Reveal from "@/src/components/animation/Reveal";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER } from "@/src/components/collections/tone";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";

/**
 * A breath between the chapters: a full-width still of incense smoke and one
 * line of copy. When the headliner has a film, the band offers it — the link
 * lands on the product page's film chapter (`#pdp-film`); without one, the
 * band is atmosphere only and has no button that leads nowhere.
 */
export default async function ArrivalBand({
  locale,
  image,
  filmHref,
}: {
  locale: Locale;
  image: { url: string; alt: string };
  filmHref: string | null;
}) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.arrival.band;

  return (
    <section className="ground-obsidian relative flex h-[26rem] items-end overflow-hidden bg-ground-bg text-ground md:h-[40rem]">
      <Image src={image.url} alt={image.alt} fill sizes="100vw" className="object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10 md:bg-linear-to-r md:from-black/80 md:via-black/30 md:to-transparent rtl:md:bg-linear-to-l" />
      <Reveal className={`relative z-1 mx-auto w-full max-w-350 pb-12 md:pb-20 ${GUTTER}`}>
        <p className="eyebrow mb-4 text-ground-accent">{copy.eyebrow}</p>
        <h2 className="max-w-xl font-heading text-3xl font-normal leading-tight md:text-5xl">{copy.heading}</h2>
        {filmHref ? (
          <LocaleLink href={filmHref} className="btn btn-outline mt-8">
            {copy.film}
          </LocaleLink>
        ) : null}
      </Reveal>
    </section>
  );
}
