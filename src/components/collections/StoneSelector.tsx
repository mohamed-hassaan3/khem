"use client";

import { useState } from "react";

/**
 * Gemstone's stone chips — light one case, dim the rest. Client island.
 *
 * The cards are server-rendered inside `<CollectionGrid>`, so this does not
 * reach into them: it prints one scoped `<style>` rule keyed on the chosen
 * slug, and each card's wrapper carries `data-stone-item`. Slugs are checked
 * against `[a-z0-9-]` before they enter the rule.
 */
const SAFE_SLUG = /^[a-z0-9-]+$/;

export default function StoneSelector({
  stones,
  label,
  allLabel,
}: {
  stones: readonly { slug: string; name: string }[];
  label: string;
  allLabel: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const safe = active && SAFE_SLUG.test(active) ? active : null;

  return (
    <nav aria-label={label} className="khem-scroll-track flex items-center gap-2 overflow-x-auto">
      {safe ? (
        <style>{`[data-stone-grid] [data-stone-item]:not([data-stone-item="${safe}"]){opacity:.28;filter:grayscale(.7)}`}</style>
      ) : null}
      <Chip label={allLabel} pressed={active === null} onClick={() => setActive(null)} />
      {stones.map((stone) => (
        <Chip
          key={stone.slug}
          label={stone.name}
          pressed={active === stone.slug}
          onClick={() => setActive(active === stone.slug ? null : stone.slug)}
        />
      ))}
    </nav>
  );
}

function Chip({ label, pressed, onClick }: { label: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      dir="auto"
      className={`h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 font-heading text-[12px] tracking-[0.12em] transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent ${
        pressed ? "border-ink bg-ink text-ivory" : "border-ground-border text-ground-muted hover:border-ground-accent/50 hover:text-ground"
      }`}
    >
      {label}
    </button>
  );
}
