"use client";

/**
 * The chapter bar — the perfume page's own table of contents, held under the
 * header while the story is read (prompts/pdp-materials-story.md, Stage B).
 *
 * Only chapters that exist are passed in: a perfume with no film has no "The
 * film". The active chapter is whichever section crosses the middle band of the
 * viewport; links scroll with the page's own `scroll-margin`, so they land
 * below this bar rather than under it.
 */
import { useEffect, useState } from "react";

export interface Chapter {
  id: string;
  label: string;
}

export default function ChapterBar({ chapters, label }: { chapters: Chapter[]; label: string }) {
  const [active, setActive] = useState(chapters[0]?.id ?? "");

  useEffect(() => {
    const targets = chapters
      .map((chapter) => document.getElementById(chapter.id))
      .filter((node): node is HTMLElement => node !== null);
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [chapters]);

  if (chapters.length < 2) return null;

  return (
    <nav
      aria-label={label}
      className="sticky top-[var(--chrome-h,3.5rem)] z-30 border-y border-ground-border bg-ground-bg/90 backdrop-blur-md transition-[top] duration-500 ease-luxury-bezier"
    >
      <ul className="mx-auto flex max-w-350 gap-6 overflow-x-auto px-4 [scrollbar-width:none] sm:px-8 lg:gap-9 lg:px-12 [&::-webkit-scrollbar]:hidden">
        {chapters.map((chapter) => {
          const isActive = chapter.id === active;
          return (
            <li key={chapter.id} className="shrink-0">
              <a
                href={`#${chapter.id}`}
                aria-current={isActive ? "location" : undefined}
                className={`-mb-px block border-b py-3.5 font-heading text-[10.5px] uppercase tracking-[0.22em] no-underline transition-colors duration-500 ease-luxury-bezier ${
                  isActive
                    ? "border-ground-accent text-ground"
                    : "border-transparent text-ground-muted hover:text-ground"
                }`}
              >
                {chapter.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
