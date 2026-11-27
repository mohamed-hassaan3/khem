"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import type { HeroSlide } from "@/src/types/content";

/**
 * The Editorial hero's images, inside its portrait frame.
 *
 * One image is a still. Two or more cross-fade on the house's
 * `slideDurationMs` — the same timing the Classic hero uses, so the desk's
 * "each image holds for" means the same thing in both styles. Reduced motion
 * keeps the first image and never rotates.
 *
 * Only the first image is eager and high priority: it is the page's largest paint. The
 * others are lazy and fade in once they are the active one.
 */
export default function HeroFrameSlides({
  slides,
  durationMs,
}: {
  slides: readonly HeroSlide[];
  durationMs: number;
}) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % slides.length);
    }, durationMs);

    return () => window.clearInterval(timer);
  }, [slides.length, durationMs]);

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
          className={`object-cover transition-opacity duration-[1400ms] ease-luxury-bezier ${
            index === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </>
  );
}
