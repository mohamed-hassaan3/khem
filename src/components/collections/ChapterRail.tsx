import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER } from "@/src/components/collections/tone";

/**
 * The catalogue's chapters as one line of links — Server Component. Sits under
 * the overview's opener: the way to a collection page for the visitor who
 * would rather browse by chapter than filter the grid.
 */
export default function ChapterRail({
  label,
  chapters,
}: {
  label: string;
  chapters: readonly { slug: string; name: string; number: string }[];
}) {
  if (chapters.length < 2) return null;
  return (
    <nav aria-label={label} className={`ground-ivory border-b border-ground-border bg-ground-bg ${GUTTER}`}>
      <ul className="khem-scroll-track m-0 mx-auto flex max-w-350 list-none gap-7 overflow-x-auto p-0 py-5 md:gap-10">
        {chapters.map((chapter) => (
          <li key={chapter.slug} className="shrink-0">
            <LocaleLink
              href={`/collections/${chapter.slug}`}
              className="group flex items-baseline gap-2.5 no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ground-accent"
            >
              <span className="font-heading text-[11px] tracking-[0.2em] text-ground-accent">{chapter.number}</span>
              <span dir="auto" className="font-heading text-[15px] tracking-[0.08em] text-ground-muted transition-colors duration-300 ease-out group-hover:text-ground">
                {chapter.name}
              </span>
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
