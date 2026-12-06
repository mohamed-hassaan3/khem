"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER } from "@/src/components/collections/tone";
import { interpolate } from "@/src/lib/i18n/interpolate";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";

/**
 * The scent-family section that changes in place (owner, 2026-12-06) — Client
 * island. Five portraits act as the switch; choosing one swaps only this
 * section: its ground (each family's own colour, `.ground-family-*`), its
 * words and its Wear / Layer / Carry shelf. The rest of the page stays.
 *
 * The five shelves are server-rendered and passed in; inactive ones are
 * `hidden`, so their lazy photographs are not fetched until shown.
 */
export interface ExplorerFamily {
  slug: ScentProfileSlug;
  name: string;
  description: string;
  imageUrl: string;
}

export default function FamilyExplorer({
  families,
  shelves,
  initial,
  currentPage = null,
  copy,
}: {
  families: readonly ExplorerFamily[];
  shelves: Readonly<Record<ScentProfileSlug, ReactNode>>;
  initial: ScentProfileSlug;
  /** The family whose own page this is — its "open the page" link is left out. */
  currentPage?: ScentProfileSlug | null;
  copy: { eyebrow: string; title: string; open: string; label: string };
}) {
  const [active, setActive] = useState<ScentProfileSlug>(initial);
  const family = families.find((entry) => entry.slug === active) ?? families[0];
  if (!family) return null;

  return (
    <section
      aria-label={copy.label}
      className={`ground-family-${family.slug} bg-ground-bg py-14 text-ground transition-[background-color,color] duration-700 ease-luxury-bezier motion-reduce:transition-none md:py-24 ${GUTTER}`}
    >
      <div className="mx-auto max-w-350">
        <p className="eyebrow text-center">{copy.eyebrow}</p>
        <h2 className="mt-3 text-center font-heading text-[clamp(1.7rem,3.6vw,3rem)] font-normal leading-tight">
          {copy.title}
        </h2>

        <div role="group" aria-label={copy.label} className="khem-scroll-track mt-6 flex justify-start gap-5 overflow-x-auto pb-2 pt-2 md:mt-10 md:justify-center md:gap-10">
          {families.map((entry) => {
            const on = entry.slug === family.slug;
            return (
              <button
                key={entry.slug}
                type="button"
                aria-pressed={on}
                onClick={() => setActive(entry.slug)}
                className="group grid shrink-0 cursor-pointer justify-items-center gap-3 focus-visible:outline-none"
              >
                <span
                  className={`relative block size-20 overflow-hidden rounded-full ring-1 ring-offset-4 ring-offset-(--color-ground-bg) transition-[box-shadow,transform] duration-500 ease-luxury-bezier group-focus-visible:ring-2 group-focus-visible:ring-gold md:size-28 ${
                    on ? "-translate-y-1 ring-ground-accent" : "ring-ground-border group-hover:ring-ground-accent/60"
                  }`}
                >
                  <Image src={entry.imageUrl} alt="" fill sizes="(min-width: 768px) 112px, 80px" className="object-cover" />
                </span>
                <span
                  dir="auto"
                  className={`font-heading text-[12px] uppercase tracking-[0.2em] md:text-[13px] ${
                    on ? "text-ground-accent" : "text-ground-muted group-hover:text-ground"
                  }`}
                >
                  {entry.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-4 border-t border-ground-border pt-8 md:mt-14 md:grid-cols-[1fr_auto] md:items-end md:gap-10 md:pt-12">
          <div>
            <p dir="auto" className="font-heading text-[clamp(2rem,4.6vw,4rem)] leading-none tracking-[0.03em]">
              {family.name}
            </p>
            <p dir="auto" className="mt-4 max-w-[60ch] text-[14px] leading-relaxed text-ground-muted">
              {family.description}
            </p>
          </div>
          {family.slug !== currentPage ? (
            <LocaleLink
              href={`/collections/${family.slug}`}
              className="btn btn-outline inline-flex h-12 items-center justify-self-start rounded-md px-7 text-[11px] tracking-[0.22em] no-underline"
            >
              {interpolate(copy.open, { name: family.name })}
            </LocaleLink>
          ) : null}
        </div>

        {families.map((entry) => (
          <div key={entry.slug} hidden={entry.slug !== family.slug} className="khem-fade">
            {shelves[entry.slug]}
          </div>
        ))}
      </div>
    </section>
  );
}
