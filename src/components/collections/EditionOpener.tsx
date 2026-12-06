import { ChevronRight } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";

/**
 * The opener of a collection edition — Server Component.
 *
 * The collection's own banner, full-bleed, with its title as the page's one
 * `h1`, an eyebrow naming the chapter, the description as a lede, and up to
 * three figures derived from the products (count, flacon, price from).
 *
 * Short on a phone (as the Stage 2 banner was, so the first row of products
 * still reaches the first screen); a cover from `md` up. The photograph is the
 * page's LCP: eager, high priority.
 */
export interface EditionOpenerProps {
  tone: EditionTone;
  homeLabel: string;
  eyebrow: string | null;
  title: string;
  lede: string;
  image: { url: string; alt: string };
  meta: readonly { label: string; value: ReactNode }[];
  /** A line under the title — the running campaign, when there is one. */
  children?: ReactNode;
}

export default function EditionOpener({
  tone,
  homeLabel,
  eyebrow,
  title,
  lede,
  image,
  meta,
  children,
}: EditionOpenerProps) {
  const dark = tone === "dark";
  return (
    <section
      className={`${groundClass(tone)} relative flex h-64 items-end overflow-hidden bg-ground-bg md:h-[78vh] md:min-h-130`}
    >
      <Image
        src={image.url}
        alt={image.alt}
        fill
        loading="eager"
        fetchPriority="high"
        sizes="100vw"
        className="object-cover"
      />
      {dark ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10"
        />
      ) : (
        <>
          <div aria-hidden="true" className="banner-scrim banner-scrim-base" />
          {/* A wash on the reading side, so type holds over a busy photograph. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden bg-linear-to-r from-ivory/80 via-ivory/35 to-transparent md:block rtl:bg-linear-to-l"
          />
        </>
      )}

      <div className={`relative z-1 w-full pb-5 md:pb-16 ${GUTTER}`}>
        <div className="mx-auto max-w-350">
          <nav aria-label={homeLabel} className="mb-2 flex items-center gap-1.5 md:mb-6">
            <LocaleLink
              href="/"
              className="text-[11px] tracking-wide text-ground-muted no-underline transition-colors duration-300 ease-out hover:text-ground"
            >
              {homeLabel}
            </LocaleLink>
            <ChevronRight size={12} strokeWidth={1.25} aria-hidden="true" className="text-ground-muted rtl:rotate-180" />
            <span aria-current="page" className="text-[11px] tracking-wide text-ground" dir="auto">
              {title}
            </span>
          </nav>

          {eyebrow ? <p className="eyebrow mb-2 md:mb-4">{eyebrow}</p> : null}
          <h1
            dir="auto"
            className="font-heading text-[34px] font-normal leading-[1.02] text-ground sm:text-5xl md:text-8xl"
          >
            {title}
          </h1>
          <p
            dir="auto"
            className="mt-2 line-clamp-2 max-w-xl text-xs leading-relaxed text-ground-muted md:mt-6 md:line-clamp-none md:text-[15px]"
          >
            {lede}
          </p>
          {children}

          {meta.length > 0 ? (
            <dl className="mt-10 hidden max-w-xl grid-cols-3 border-t border-ground-border md:grid">
              {meta.map((item, index) => (
                <div
                  key={item.label}
                  className={`grid gap-1 pt-4 ${index ? "border-s border-ground-border ps-5" : "pe-5"}`}
                >
                  <dt className="text-[10px] uppercase tracking-[0.24em] text-ground-muted">{item.label}</dt>
                  <dd className="font-heading text-xl tracking-[0.04em] text-ground">{item.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}
