"use client";

import { getImageProps } from "next/image";

import fullLogo from "@/public/logo/full-logo-transparent.webp";

import { INTRO_LOGO_SIZES } from "./intro-logo";

/**
 * Starts the intro artwork's download at high priority — home page only.
 *
 * The intro plays on `/` and `/ar` alone, and there the artwork is the first
 * thing painted and the page's largest one (its LCP). `<CinematicIntro>` lives
 * in the shared layout and marks its `<img>` lazy so the other pages never
 * fetch it; this hint, rendered by the home route, puts it back at the front of
 * the queue where it is actually shown. React hoists it into `<head>`.
 *
 * A Client Component, deliberately. From a Server Component, a preload — by
 * `ReactDOM.preload()` or as a `<link rel="preload">` element alike — travels
 * as a resource hint inside the page's RSC payload, and React acts on hints the
 * moment a payload arrives, *including a prefetch*. Every page prefetches `/`
 * (the header logo links there), so the hint made every page download the
 * artwork after all (measured; prompts/site-speed.md, A1). From a Client
 * Component the payload carries only a reference: the server render still
 * writes the `<link>` into the home page's `<head>`, and a prefetch acts on
 * nothing. A client-side navigation *to* home renders it too, which costs one
 * cached 11 KB image and nothing else.
 *
 * The candidate is computed with the same `src` and `sizes` as the `<Image>`,
 * so the browser reuses this response rather than choosing a second size.
 * Everything passed is a build-time constant.
 *
 * A returning visitor in the same tab (intro already seen) still receives the
 * hint: one cached 11 KB image, accepted.
 */
export default function IntroLogoPreload() {
  const { props } = getImageProps({
    src: fullLogo,
    alt: "",
    sizes: INTRO_LOGO_SIZES,
  });

  return (
    <link
      rel="preload"
      as="image"
      href={props.src}
      imageSrcSet={props.srcSet}
      imageSizes={props.sizes}
      fetchPriority="high"
    />
  );
}
