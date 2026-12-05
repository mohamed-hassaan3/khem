import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";

/**
 * Three gestures — how a mist is worn. Server Component. `band`: three columns
 * (Body Mist); `timeline`: a vertical line with numbered stops (Hair Mist).
 */
const ROMAN = ["I", "II", "III"];

export default function Gestures({
  tone,
  layout,
  eyebrow,
  title,
  steps,
}: {
  tone: EditionTone;
  layout: "band" | "timeline";
  eyebrow: string;
  title: string;
  steps: readonly { title: string; text: string }[];
}) {
  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-16 text-ground md:py-24 ${GUTTER}`}>
      <div className={`mx-auto max-w-350 ${layout === "timeline" ? "grid gap-10 md:grid-cols-[5fr_7fr] md:gap-18" : ""}`}>
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-3 font-heading text-[clamp(1.9rem,4vw,3.6rem)] font-normal leading-tight">{title}</h2>
        </div>
        {layout === "band" ? (
          <ol className="m-0 mt-10 grid list-none gap-8 p-0 md:mt-14 md:grid-cols-3 md:gap-10">
            {steps.map((step, index) => (
              <li key={step.title} className="grid gap-3 border-t border-ground-border pt-5">
                <span className="font-heading text-[13px] tracking-[0.26em] text-ground-accent">{ROMAN[index]}</span>
                <h3 className="font-heading text-xl font-normal tracking-[0.06em]">{step.title}</h3>
                <p className="max-w-[40ch] text-[14px] leading-relaxed text-ground-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="relative m-0 list-none border-s border-ground-border p-0 ps-8">
            {steps.map((step, index) => (
              <li key={step.title} className="relative pb-10 last:pb-0">
                <span
                  aria-hidden="true"
                  className="absolute -start-[calc(2rem+0.375rem)] top-1 size-3 rotate-45 border border-ground-accent bg-ground-bg"
                />
                <span className="font-heading text-[13px] tracking-[0.26em] text-ground-accent">{ROMAN[index]}</span>
                <h3 className="mt-1 font-heading text-xl font-normal tracking-[0.06em]">{step.title}</h3>
                <p className="mt-2 max-w-[44ch] text-[14px] leading-relaxed text-ground-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
