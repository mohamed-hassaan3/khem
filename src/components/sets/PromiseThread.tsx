import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import { GUTTER } from "@/src/components/collections/tone";

/**
 * Numbered steps on a gold thread — the discovery promise, and the gift
 * ritual's order of presentation. The thread runs between the numerals from
 * `md`; on a phone the steps stack beside their numerals. Two steps lay out as
 * two (the credit step is dropped when the benefit is off), never a
 * three-column grid with a hole in it.
 */
const ROMAN = ["I", "II", "III", "IV"] as const;

export default function PromiseThread({
  eyebrow,
  heading,
  steps,
  ground = "ground-stone",
  id,
}: {
  eyebrow: string;
  heading: string;
  steps: readonly { title: string; body: string }[];
  ground?: string;
  id?: string;
}) {
  const two = steps.length === 2;

  return (
    <section id={id} className={`${ground} scroll-mt-20 bg-ground-bg py-16 text-ground md:py-28 ${GUTTER}`}>
      <Reveal className="mx-auto mb-10 max-w-2xl text-center md:mb-16">
        <p className="eyebrow mb-3 md:mb-4">{eyebrow}</p>
        <h2 className="font-heading text-3xl font-normal md:text-5xl">{heading}</h2>
      </Reveal>

      {/* The thread is a sibling of the list, not a child: an `<ol>` holds
          only `<li>`s. */}
      <div className={`relative mx-auto ${two ? "max-w-4xl" : "max-w-350"}`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[16%] top-7 hidden h-px bg-gold/60 md:block"
        />
        <ol className={`relative m-0 grid list-none gap-10 p-0 md:gap-12 ${two ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {steps.map((step, index) => (
            <Reveal
              as="li"
              key={step.title}
              delay={revealStagger(index)}
              className="relative flex gap-5 text-start md:flex-col md:items-center md:text-center"
            >
              <span
                aria-hidden="true"
                dir="ltr"
                className="relative grid size-14 shrink-0 place-items-center rounded-full border border-gold bg-ground-bg font-heading text-lg text-ground-accent"
              >
                {ROMAN[index]}
              </span>
              <div>
                <h3 className="mb-2 font-heading text-lg font-normal md:mt-2 md:text-xl">{step.title}</h3>
                <p className="max-w-xs text-[13px] leading-loose text-ground-muted md:mx-auto">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
