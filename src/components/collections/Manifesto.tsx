import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";

/** One line set large — a pause before (or between) the shelves. Server Component. */
export default function Manifesto({
  text,
  tone,
  eyebrow = null,
}: {
  text: string;
  tone: EditionTone;
  eyebrow?: string | null;
}) {
  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-9 text-center md:py-28 ${GUTTER}`}>
      <span aria-hidden="true" className="mx-auto mb-5 block h-px w-10 bg-ground-accent md:mb-10 md:w-12" />
      {eyebrow ? <p className="eyebrow mb-4 md:mb-6">{eyebrow}</p> : null}
      <p
        dir="auto"
        className="mx-auto max-w-4xl font-heading text-[clamp(1.15rem,3.4vw,3rem)] font-normal leading-[1.2] tracking-[0.02em] text-ground"
      >
        {text}
      </p>
    </section>
  );
}
