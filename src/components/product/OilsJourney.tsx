/**
 * What is inside the bottle — the natural-oils block every perfume page closes
 * its story on (prompts/pdp-materials-story.md, Stage B). Server Component; the
 * words and photographs are edited in Admin → Content → Natural oils. The
 * supplier is never named (owner, 2026-12-03).
 */
import Image from "next/image";

import falcon from "@/public/logo/logo-transparent.webp";

import type { OilsStory } from "@/src/services/product-story";

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

export default function OilsJourney({ id, story, sealText }: { id: string; story: OilsStory; sealText: string }) {
  return (
    <section id={id} className="ground-obsidian scroll-mt-[calc(var(--chrome-h,3.5rem)+3.25rem)] bg-ground-bg px-4 py-16 text-ground sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto grid max-w-350 gap-10 lg:grid-cols-[5fr_7fr] lg:gap-18">
        <div className="grid content-start gap-5 lg:sticky lg:top-[calc(var(--chrome-h,3.5rem)+5rem)] lg:self-start">
          <p className="text-[10px] uppercase tracking-[0.28em] text-ground-accent">{story.eyebrow}</p>
          <h2 className="font-heading text-[clamp(2rem,4.6vw,4.2rem)] font-normal leading-[1.02]">{story.title}</h2>
          <p className="max-w-[46ch] text-[14px] leading-relaxed text-ground-muted" dir="auto">{story.body}</p>
          <div className="flex items-center gap-5">
            <Seal text={sealText} />
            <dl className="grid flex-1 grid-cols-3 border-t border-ground-border">
              {story.pillars.map((pillar, index) => (
                <div key={pillar.title} className={`grid gap-1 pt-3 ${index ? "border-s border-ground-border ps-3" : "pe-3"}`}>
                  <dt className="font-heading text-[15px] tracking-[0.06em]">{pillar.title}</dt>
                  <dd className="text-[11px] leading-snug text-ground-muted">{pillar.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <ol className="m-0 list-none p-0">
          {story.steps.map((step, index) => (
            <li key={step.id} className="grid grid-cols-[6rem_1fr] items-center gap-4 border-t border-ground-border py-5 sm:grid-cols-[12rem_1fr] sm:gap-8">
              <div className="relative aspect-[4/3] overflow-hidden bg-ground-subtle/20">
                {step.imageUrl ? (
                  <Image src={step.imageUrl} alt={step.imageAlt} fill sizes="(min-width: 640px) 192px, 96px" className="object-cover" />
                ) : null}
              </div>
              <div>
                <p className="font-heading text-[11px] tracking-[0.26em] text-ground-accent">{ROMAN[index]}</p>
                <h3 className="mt-1 font-heading text-[17px] font-normal tracking-[0.08em]">{step.title}</h3>
                <p className="mt-1.5 max-w-[46ch] text-[13px] leading-relaxed text-ground-muted" dir="auto">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** The rotating seal: the claim set in a ring around the house falcon (owner, 2026-12-05). */
function Seal({ text }: { text: string }) {
  return (
    <span className="relative block size-24 shrink-0 text-ground-accent" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="size-full animate-[spin_40s_linear_infinite] motion-reduce:animate-none">
        <defs>
          <path id="oils-seal-ring" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text className="fill-current text-[9px] uppercase">
          <textPath href="#oils-seal-ring" textLength="234" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        <Image src={falcon} alt="" width={26} height={31} sizes="26px" className="h-[1.9rem] w-auto" />
      </span>
    </span>
  );
}
