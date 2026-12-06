"use client";

import { useState, type ReactNode } from "react";

import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import { GUTTER } from "@/src/components/collections/tone";

/**
 * A shelf with "one ritual or both" chips — Client island. The cards are
 * server-rendered and passed in; filtering is in place, no URL change (the
 * `<CollectionGrid>` precedent: a search param would opt the route out of ISR).
 * The chips hide when there is only one scope.
 */
export default function ScopedGrid({
  items,
  scopes,
  allLabel,
  label,
  emptyLabel,
  heading,
}: {
  items: readonly { id: string; scope: string; node: ReactNode }[];
  scopes: readonly { key: string; label: string }[];
  allLabel: string;
  label: string;
  emptyLabel: string;
  /** Visually hidden h2 over the cards (their names are h3s). */
  heading: string;
}) {
  const [scope, setScope] = useState<string | null>(null);
  const shown = scope ? items.filter((item) => item.scope === scope) : items;
  const offered = scopes.filter((option) => items.some((item) => item.scope === option.key));

  return (
    <section className={`ground-ivory bg-ground-bg pb-16 pt-8 md:pb-28 md:pt-12 ${GUTTER}`}>
      <div className="mx-auto max-w-350">
        <h2 className="sr-only">{heading}</h2>
        {offered.length > 1 ? (
          <nav aria-label={label} className="khem-scroll-track mb-6 flex gap-2 overflow-x-auto md:mb-10">
            {[{ key: null, label: allLabel }, ...offered].map((option) => (
              <button
                key={option.key ?? "all"}
                type="button"
                aria-pressed={scope === option.key}
                onClick={() => setScope(option.key)}
                dir="auto"
                className={`h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 font-heading text-[12px] tracking-[0.12em] transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent ${
                  scope === option.key
                    ? "border-ink bg-ink text-ivory"
                    : "border-ground-border text-ground-muted hover:border-ground-accent/50 hover:text-ground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </nav>
        ) : null}
        {shown.length === 0 ? (
          <p className="py-14 text-center text-[13px] leading-loose text-ground-muted">{emptyLabel}</p>
        ) : (
          <div key={scope ?? "all"} className="khem-fade grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-4">
            {shown.map((item, index) => (
              <Reveal key={item.id} delay={revealStagger(index)} className="h-full">
                {item.node}
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
