import Image from "next/image";

import Reveal from "@/src/components/animation/Reveal";
import { GUTTER } from "@/src/components/collections/tone";
import LocaleLink from "@/src/components/i18n/LocaleLink";

/**
 * The last band of a set page: golden light through a carved temple passage,
 * and the other set page offered — discovery as a gift, or a gift that is a
 * discovery. The photograph is a code constant (an Unsplash photograph hosted on the house Cloudinary; AI replacement prompt
 * in `src/docs/quick-access-banner-prompts.md`).
 */
export const TEMPLE_PASSAGE_IMAGE =
  "https://res.cloudinary.com/co1xzkhf/image/upload/v1797161672/temple-passage-sets-closing.webp";

export default function SetsClosing({
  copy,
  href,
  imageAlt,
}: {
  copy: { eyebrow: string; heading: string; body: string; cta: string };
  href: string;
  imageAlt: string;
}) {
  return (
    <section className="ground-obsidian relative flex min-h-[26rem] items-center overflow-hidden bg-ground-bg text-ground md:min-h-[34rem]">
      <Image src={TEMPLE_PASSAGE_IMAGE} alt={imageAlt} fill sizes="100vw" className="object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-black/72" />
      <Reveal className={`relative z-1 mx-auto max-w-2xl py-16 text-center ${GUTTER}`}>
        <p className="eyebrow mb-4 text-ground-accent">{copy.eyebrow}</p>
        <h2 className="font-heading text-3xl font-normal leading-tight md:text-5xl">{copy.heading}</h2>
        <p className="mx-auto mb-8 mt-4 max-w-md text-[13px] leading-loose text-ground-muted md:text-sm">{copy.body}</p>
        <LocaleLink href={href} className="btn btn-outline">
          {copy.cta}
        </LocaleLink>
      </Reveal>
    </section>
  );
}
