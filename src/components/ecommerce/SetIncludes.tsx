"use client";

import { useId, useState } from "react";

import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * A set's contents on a card: the first {@link VISIBLE} entries, then
 * "+ N more" (prompts/quick-access-pages-redesign.md, Fix C).
 *
 * The Complete Library lists twelve vials, and printed in full it made its card
 * a tower — and, in an equal-height grid, made every card beside it one too. The
 * card lists enough to tell one box from another; the button opens the rest in
 * place, and the set's own page keeps the complete list.
 *
 * The button sits at `z-2`, above the card's stretched link (`z-1`), so opening
 * the list never navigates. The hidden entries stay in the DOM only when open:
 * the count is announced in the button's label, which is what a screen reader
 * needs before deciding to expand.
 */
const VISIBLE = 3;

export interface SetIncludesProps {
  includes: readonly string[];
  /** The ground's tone: dark grounds take the gold accent, light the deep gold. */
  tone?: "light" | "dark";
  className?: string;
}

export default function SetIncludes({ includes, tone = "light", className = "" }: SetIncludesProps) {
  const dict = useDictionary();
  const [open, setOpen] = useState(false);
  const listId = useId();

  if (includes.length === 0) return null;

  const hidden = includes.length - VISIBLE;
  const shown = open || hidden <= 0 ? includes : includes.slice(0, VISIBLE);
  const dot = tone === "dark" ? "bg-gold" : "bg-gold-deep";

  return (
    <div className={className}>
      <ul id={listId} className="m-0 flex list-none flex-col gap-1.5 p-0">
        {shown.map((entry, index) => (
          <li
            // Free text from the admin; two identical lines are possible.
            key={`${index}-${entry}`}
            className="flex items-center gap-2.5 text-[11px] leading-snug tracking-wide text-ground-muted sm:text-xs"
          >
            <span aria-hidden="true" className={`size-1 shrink-0 rotate-45 ${dot}`} />
            {entry}
          </li>
        ))}
      </ul>

      {hidden > 0 ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((value) => !value)}
          className="relative z-2 mt-2 cursor-pointer py-1 text-[11px] tracking-[0.06em] text-ground-accent underline decoration-ground-accent/40 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-ground-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:text-xs"
        >
          {open ? dict.quickAccess.sets.showLess : interpolate(dict.quickAccess.sets.showMore, { count: hidden })}
        </button>
      ) : null}
    </div>
  );
}
