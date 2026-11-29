import type { StaticImageData } from "next/image";

import craft from "@/public/home/gallery/craft.jpg";
import heritage from "@/public/home/gallery/heritage.jpg";
import ingredients from "@/public/home/gallery/ingredients.jpg";
import journal from "@/public/home/gallery/journal.jpg";

/*
 * The Gallery home page's house photographs — the full-screen backdrops of
 * the sections that show no product.
 *
 * Only four, on purpose (prompts/home-page-gallery-style.md, decision 3): the
 * sections that sell something — the first screen, Collections, Best Sellers,
 * New Arrival — draw the house's own stored photographs of its own bottles,
 * never a generated stand-in. These four show a place, a craft or materials,
 * so a house photograph is honest there.
 *
 * Any of them is replaced by typing a "Backdrop photo" for the section in
 * Content → Home page (`settings.copy.imageUrl`). The prompts that made them,
 * and how to make the next ones, are in `src/docs/home-gallery-image-prompts.md`.
 *
 * Static imports, so `next/image` knows each size (no layout shift), serves
 * AVIF/WebP, and gives a blur placeholder for free.
 */

export interface Backdrop {
  src: StaticImageData | string;
  /** Where the subject sits, so `object-cover` never crops it under the copy. */
  position: string;
}

export const GALLERY_DEFAULT_BACKDROPS = {
  heritage: { src: heritage, position: "50% 45%" },
  craft: { src: craft, position: "70% 50%" },
  ingredients: { src: ingredients, position: "50% 50%" },
  journal: { src: journal, position: "30% 50%" },
} as const satisfies Record<string, Backdrop>;
