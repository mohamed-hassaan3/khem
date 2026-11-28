"use client";

import { Pause, Play } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";

import { interpolate } from "@/src/lib/i18n/interpolate";
import type { HeroSlide } from "@/src/types/content";

/**
 * The Editorial hero's images, inside its rounded portrait frame.
 *
 * One image is a still. Two or more cross-fade on the house's
 * `slideDurationMs` — the same timing the Classic hero uses — and carry the
 * same controls at the foot of the frame: a pause toggle, then one hairline
 * per slide, the active one filling in gold over the slide's duration. Each
 * hairline is a button to that slide.
 *
 * Reduced motion keeps the first image and never rotates (the controls still
 * let a visitor step through by hand).
 *
 * Only the first image is eager and high priority: it is the page's largest
 * paint. The others are lazy and fade in once they are the active one.
 */
export default function HeroFrameSlides({
  slides,
  durationMs,
  labels,
}: {
  slides: readonly HeroSlide[];
  durationMs: number;
  /** `slide` takes `{index}` and `{total}`. */
  labels: { slide: string; pause: string; play: string };
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  /** Bumped to restart the gold fill when a slide is chosen or play resumes. */
  const [epoch, setEpoch] = useState(0);
  const reduced = useReducedMotion() ?? false;

  const rotates = slides.length > 1;

  useEffect(() => {
    if (!rotates || paused || reduced) return;

    const timer = window.setTimeout(() => {
      setActive((index) => (index + 1) % slides.length);
      setEpoch((value) => value + 1);
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [rotates, paused, reduced, durationMs, slides.length, active, epoch]);

  function show(index: number) {
    setActive(index);
    setEpoch((value) => value + 1);
  }

  return (
    <>
      {slides.map((slide, index) => (
        <Image
          key={slide.id}
          src={slide.imageUrl}
          alt={index === active ? slide.alt : ""}
          aria-hidden={index === active ? undefined : true}
          fill
          loading={index === 0 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "low"}
          sizes="(min-width: 768px) 55vw, 100vw"
          className={`object-cover transition-opacity duration-1400 ease-luxury-bezier ${
            index === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {rotates ? (
        <>
          {/* A soft shade under the controls, so they read on a light image. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ink/45 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-2 z-10 flex items-center justify-center gap-1 px-4 md:bottom-4">
            <button
              type="button"
              onClick={() => {
                setPaused((value) => !value);
                setEpoch((value) => value + 1);
              }}
              aria-label={paused ? labels.play : labels.pause}
              aria-pressed={paused}
              className="flex size-8 shrink-0 items-center justify-center text-ivory/60 transition-colors duration-500 hover:text-ivory focus:outline-none focus-visible:text-gold-soft"
            >
              {paused ? (
                <Play size={14} strokeWidth={1.25} aria-hidden />
              ) : (
                <Pause size={14} strokeWidth={1.25} aria-hidden />
              )}
            </button>

            {slides.map((slide, at) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => show(at)}
                aria-label={interpolate(labels.slide, {
                  index: at + 1,
                  total: slides.length,
                })}
                aria-current={at === active || undefined}
                className="group flex h-8 shrink-0 items-center px-1.5 focus:outline-none"
              >
                <span
                  className={`relative block h-0.75 overflow-hidden rounded-full bg-ivory/35 transition-[width,background-color] duration-700 ease-luxury-bezier group-hover:bg-ivory/60 group-focus-visible:bg-gold motion-reduce:transition-none ${
                    at === active ? "w-10 md:w-12" : "w-2.5"
                  }`}
                >
                  {at === active && !reduced ? (
                    <span
                      key={`${epoch}-${at}`}
                      style={{
                        animationDuration: `${durationMs}ms`,
                        animationPlayState: paused ? "paused" : "running",
                      }}
                      className="khem-hero-progress absolute inset-0 block bg-gold-soft"
                    />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
