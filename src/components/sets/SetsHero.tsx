import { ChevronRight } from "lucide-react";
import Image from "next/image";

import { GUTTER } from "@/src/components/collections/tone";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import NavGround from "@/src/components/NavGround";

/**
 * The opening of the two set pages (`prompts/quick-access-pages-redesign.md`).
 *
 * The photograph is the category's stored banner — the admin's to change — under
 * a dark scrim, so the page opens in the same register as the collection
 * editions and New Arrival. Discovery centres its title (an invitation);
 * Gift sets it to the reading side with a framed second look at the banner
 * (an object being presented).
 */
export interface SetsHeroProps {
  align: "center" | "start";
  homeLabel: string;
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  description: string;
  note: string | null;
  image: { url: string; alt: string };
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}

export default function SetsHero({
  align,
  homeLabel,
  eyebrow,
  titleLead,
  titleAccent,
  description,
  note,
  image,
  primary,
  secondary,
}: SetsHeroProps) {
  const centred = align === "center";
  const title = `${titleLead} ${titleAccent}`;

  return (
    <section className="ground-obsidian relative flex min-h-[34rem] items-end overflow-hidden bg-ground-bg text-ground md:min-h-[calc(100svh-7.5rem)] lg:min-h-[40rem]">
      <NavGround ground="obsidian" />
      <Image
        src={image.url}
        alt={image.alt}
        fill
        loading="eager"
        // Gift repeats this photograph in a frame, which is then the largest
        // paint; the full-bleed copy behind it steps back.
        fetchPriority={centred ? "high" : "low"}
        sizes="100vw"
        className={`object-cover ${centred ? "" : "md:opacity-45"}`}
      />
      <div
        aria-hidden="true"
        className={
          centred
            ? "absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_50%_60%,rgb(13_13_13/0.62),rgb(13_13_13/0.9))]"
            : "absolute inset-0 bg-linear-to-t from-black/92 via-black/75 to-black/50 md:bg-linear-to-r md:from-black/92 md:via-black/70 md:to-black/30 rtl:md:bg-linear-to-l"
        }
      />

      <div className={`relative z-1 mx-auto w-full max-w-350 pb-12 pt-24 md:pb-20 ${GUTTER}`}>
        <nav
          aria-label={homeLabel}
          className={`mb-6 flex items-center gap-1.5 md:mb-10 ${centred ? "justify-center" : ""}`}
        >
          <LocaleLink href="/" className="text-[11px] tracking-wide text-ground-muted no-underline transition-colors duration-300 ease-out hover:text-ground">
            {homeLabel}
          </LocaleLink>
          <ChevronRight size={12} strokeWidth={1.25} aria-hidden="true" className="text-ground-muted rtl:rotate-180" />
          <span aria-current="page" className="text-[11px] tracking-wide text-ground">
            {title}
          </span>
        </nav>

        <div className={`grid items-end gap-10 ${centred ? "text-center" : "lg:grid-cols-12"}`}>
          <div className={centred ? "mx-auto max-w-3xl" : "lg:col-span-6"}>
            <p className="eyebrow mb-4 text-ground-accent md:mb-6">{eyebrow}</p>
            <h1 className="font-heading text-5xl font-normal leading-[0.95] tracking-[0.02em] md:text-8xl">
              {titleLead} <span className="text-ground-accent">{titleAccent}</span>
            </h1>
            <div className={`gold-line my-6 w-20 md:my-9 ${centred ? "mx-auto" : ""}`} />
            <p className={`max-w-xl text-[13px] leading-loose text-ground-muted md:text-[15px] ${centred ? "mx-auto" : ""}`}>
              {description}
            </p>
            {note ? (
              <p className={`mt-4 text-[12px] tracking-wide text-ground-accent md:text-[13px]`}>
                <span aria-hidden="true">✦ </span>
                {note}
              </p>
            ) : null}
            <div className={`mt-8 flex flex-wrap gap-3 md:mt-10 ${centred ? "justify-center" : ""}`}>
              <a href={primary.href} className="btn btn-gold">
                {primary.label}
              </a>
              {secondary ? (
                <a href={secondary.href} className="btn btn-outline">
                  {secondary.label}
                </a>
              ) : null}
            </div>
          </div>

          {/* Gift: the banner again, framed — the box presented on its own. */}
          {centred ? null : (
            <div className="relative hidden lg:col-span-5 lg:col-start-8 lg:block">
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-4 -end-4 start-4 top-4 border border-gold/30" />
              <div className="relative aspect-4/5 overflow-hidden">
                <Image src={image.url} alt="" aria-hidden="true" fill loading="eager" fetchPriority="high" sizes="40vw" className="object-cover" />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
