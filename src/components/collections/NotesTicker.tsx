import { groundClass, type EditionTone } from "@/src/components/collections/tone";

/**
 * The notes a collection is made of, running slowly across the page — Server
 * Component, CSS-only (`.edition-ticker-run`). Decorative: every note is on
 * the cards' backs and the product pages, so the band is `aria-hidden`.
 */
const MIN_ITEMS = 12;

export default function NotesTicker({
  notes,
  tone,
  grounded = true,
}: {
  notes: readonly string[];
  tone: EditionTone;
  /** `false`: take the ground of the wrapper (a scent family's colour). */
  grounded?: boolean;
}) {
  if (notes.length === 0) return null;
  // Repeat a short list so one copy always spans a wide screen.
  const run: string[] = [];
  while (run.length < MIN_ITEMS) run.push(...notes);

  return (
    <div
      aria-hidden="true"
      className={`${grounded ? groundClass(tone) : ""} overflow-hidden border-y border-ground-border bg-ground-bg py-3 md:py-5`}
    >
      <div className="edition-ticker-run">
        {[0, 1].map((copy) => (
          <ul key={copy} className="m-0 flex shrink-0 list-none items-center p-0">
            {run.map((note, index) => (
              <li
                key={`${copy}-${index}`}
                dir="auto"
                className="flex items-center gap-7 whitespace-nowrap px-7 font-heading text-[11px] uppercase tracking-[0.3em] text-ground-muted md:text-[15px]"
              >
                {note}
                <span className="size-1 rotate-45 bg-ground-accent" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
