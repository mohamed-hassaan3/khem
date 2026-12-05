"use client";

/**
 * The perfume's film (prompts/pdp-materials-story.md, Stage B).
 *
 * Built on `InViewVideo`'s rules — no download until the film is near the
 * screen, the phone or desktop cut from one Cloudinary link, no sound — plus
 * the one control the owner asked for: pause / play, bottom right. A visitor's
 * pause is respected: scrolling away and back does not restart the film.
 * Under reduced motion or Data Saver it never starts by itself, but the button
 * still plays it, because pressing play is the visitor's own choice.
 */
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { MOBILE_MEDIA_QUERY, firstFramePoster, videoSources } from "@/src/lib/video-url";
import { useDictionary } from "@/src/providers/i18n-provider";

export default function ProductFilm({ id, url, title }: { id: string; url: string; title: string }) {
  const dict = useDictionary().productStory;
  const ref = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(false);
  const sources = videoSources(url);
  const poster = firstFramePoster(sources.desktop, 1600);

  function load(video: HTMLVideoElement) {
    if (!video.getAttribute("src")) {
      video.src = window.matchMedia(MOBILE_MEDIA_QUERY).matches ? sources.mobile : sources.desktop;
    }
  }

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduced || saveData) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          if (userPaused.current) return;
          load(video);
          void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `load` only reads the two stable sources
  }, [sources.desktop, sources.mobile]);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      userPaused.current = false;
      load(video);
      void video.play().catch(() => undefined);
    } else {
      userPaused.current = true;
      video.pause();
    }
  }

  return (
    <section id={id} className="scroll-mt-[calc(var(--chrome-h,3.5rem)+3.25rem)] px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-350">
        <p className="text-[10px] uppercase tracking-[0.28em] text-ground-accent">{dict.filmEyebrow}</p>
        <h2 className="mt-3 font-heading text-[clamp(1.9rem,4vw,3.6rem)] font-normal leading-tight">{title}</h2>
        <figure className="relative mt-8 aspect-[4/5] overflow-hidden bg-ground-subtle/20 sm:aspect-video lg:max-h-[80vh] lg:w-full">
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element -- a Cloudinary first frame, already sized
            <img src={poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          ) : null}
          <video
            ref={ref}
            muted
            loop
            playsInline
            preload="none"
            aria-label={title}
            onPlaying={() => {
              setPlaying(true);
              setShown(true);
            }}
            onPause={() => setPlaying(false)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-luxury-bezier ${shown ? "opacity-100" : "opacity-0"}`}
          />
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? dict.pause : dict.play}
            className="absolute bottom-4 end-4 grid size-12 place-items-center rounded-full border border-ivory/60 bg-black/35 text-ivory backdrop-blur-md transition-colors duration-500 ease-luxury-bezier hover:bg-black/60"
          >
            {playing ? (
              <Pause size={18} strokeWidth={1.25} aria-hidden="true" />
            ) : (
              <Play size={18} strokeWidth={1.25} aria-hidden="true" className="ms-0.5" />
            )}
          </button>
        </figure>
      </div>
    </section>
  );
}
