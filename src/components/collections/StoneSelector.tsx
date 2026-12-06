"use client";

import { useState } from "react";

/**
 * Gemstone's stone selector — Client island, drawn as in the mockup: each
 * stone a small faceted gem in its own hue, its name in the heading face and
 * its first top note beneath. Choosing one lifts and turns its gem, lights its
 * bottle and colour poster, dims the rest, and turns that poster's facet.
 *
 * The cards are server-rendered inside `<CollectionGrid>`, so this does not
 * reach into them: it prints one scoped `<style>` rule keyed on the chosen
 * slug; each tile's wrapper carries `data-stone-item`. Slugs are checked
 * against `[a-z0-9-]` before they enter the rule.
 */
const SAFE_SLUG = /^[a-z0-9-]+$/;

export default function StoneSelector({
  stones,
  label,
}: {
  stones: readonly { slug: string; name: string; note: string | null; hue: string }[];
  label: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const safe = active && SAFE_SLUG.test(active) ? active : null;

  return (
    <nav aria-label={label} className="khem-scroll-track flex items-center gap-2 overflow-x-auto md:justify-between">
      {safe ? (
        <style>{`[data-stone-grid] [data-stone-item]:not([data-stone-item="${safe}"]){opacity:.28;filter:grayscale(.7)}[data-stone-grid] [data-stone-item="${safe}"] .gem-poster-facet{transform:rotate(14deg) scale(1.05)}`}</style>
      ) : null}
      {stones.map((stone) => {
        const on = active === stone.slug;
        return (
          <button
            key={stone.slug}
            type="button"
            aria-pressed={on}
            onClick={() => setActive(on ? null : stone.slug)}
            className="group flex shrink-0 cursor-pointer items-center gap-3 py-1.5 pe-3 text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ground-accent"
          >
            <span
              aria-hidden="true"
              style={{ background: stone.hue }}
              className={`gem-facet-shape block size-[30px] shrink-0 transition-transform duration-[600ms] ease-luxury-bezier group-hover:-translate-y-[3px] group-hover:rotate-[8deg] motion-reduce:transition-none ${
                on ? "-translate-y-[3px] rotate-[8deg]" : ""
              }`}
            />
            <span className="grid">
              <span
                dir="auto"
                className={`font-heading text-[13px] uppercase tracking-[0.14em] transition-colors duration-300 ${
                  on ? "text-ground-accent" : "text-ground"
                }`}
              >
                {stone.name}
              </span>
              {stone.note ? (
                <span dir="auto" className="text-[11px] text-ground-muted">
                  {stone.note}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
