import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

/*
 * One Gallery section: a full-screen photograph, a scrim from the side the
 * copy sits on, and the copy. Server-rendered; the only client code on the
 * page is `SlideStack`.
 *
 * Exactly one screen tall (`h-svh`), so every slide is one section and the
 * stack's stops are the panels' tops. The first panel sits under the fixed
 * header (GalleryHome pulls the stack up by `--header-h`), so the copy's top
 * padding clears it.
 */

export type GalleryTone = "start" | "end" | "bottom" | "deep" | "light";

const SCRIM: Record<GalleryTone, string> = {
  start: "gallery-scrim-start",
  end: "gallery-scrim-end",
  bottom: "gallery-scrim-bottom",
  deep: "gallery-scrim-deep",
  light: "gallery-scrim-light",
};

/** Where the copy block sits, per tone. Phones always read it at the foot. */
const PLACE: Record<GalleryTone, string> = {
  start: "content-end justify-items-start text-start",
  end: "content-end justify-items-start text-start lg:justify-items-end lg:text-end",
  bottom: "content-end justify-items-start text-start",
  deep: "content-center justify-items-center text-center",
  light: "content-center justify-items-center text-center",
};

export interface GalleryPhoto {
  src: StaticImageData | string;
  alt: string;
  /** CSS `object-position` — where the subject is. */
  position?: string;
}

export default function GalleryPanel({
  photo,
  tone,
  first = false,
  label,
  film,
  children,
}: {
  photo: GalleryPhoto | null;
  /**
   * A film to play over the photograph (the hero's, or New Arrival's). The
   * film component brings its own poster, so the photograph is not drawn.
   */
  film?: ReactNode;
  tone: GalleryTone;
  /** The first screen: its photograph is the page's LCP and loads at once. */
  first?: boolean;
  /** The section's accessible name. */
  label: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      /*
       * The ground classes set the text and token colours shared components
       * read (`text-ground`, the newsletter field, the testimonial carousel):
       * ivory on the dark scrims, ink on the one bright photograph.
       */
      className={`relative isolate grid h-svh overflow-hidden ${
        tone === "light" ? "ground-ivory" : "ground-obsidian"
      }`}
    >
      {film ? (
        <div className="gallery-photo absolute inset-0 -z-20">{film}</div>
      ) : photo ? (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="100vw"
          loading={first ? "eager" : "lazy"}
          fetchPriority={first ? "high" : "auto"}
          style={{ objectPosition: photo.position ?? "50% 50%" }}
          className="gallery-photo -z-20 object-cover"
        />
      ) : null}
      <div aria-hidden="true" className={`absolute inset-0 -z-10 ${SCRIM[tone]}`} />

      <div
        className={`grid w-full gap-4 px-6 pt-[calc(var(--header-h)+28px)] pb-[max(84px,calc(env(safe-area-inset-bottom,0px)+72px))] md:gap-5.5 md:px-[clamp(32px,6vw,96px)] lg:pb-[max(56px,calc(env(safe-area-inset-bottom,0px)+40px))] ${PLACE[tone]}`}
      >
        {children}
      </div>
    </section>
  );
}
