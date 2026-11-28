import type { CopyTextField, LandingSectionKey } from "@/src/lib/landing-sections";

/**
 * How the Home page editor names and shapes each wording field. Plain words:
 * the person reading this may never have seen the code.
 */
export const COPY_FIELD_LABELS: Record<CopyTextField, string> = {
  eyebrow: "Small label",
  heading: "Heading",
  intro: "Short paragraph under the heading",
  body1: "First paragraph",
  body2: "Second paragraph",
  ctaLabel: "Button text",
  imageAlt: "Photo description",
  strip: "Line of brand words",
  title: "Title",
  description: "Paragraph",
};

/** Fields edited in a text area rather than a one-line input. */
export const MULTILINE_FIELDS: ReadonlySet<CopyTextField> = new Set([
  "intro",
  "body1",
  "body2",
  "description",
]);

/** Fields only the Editorial style prints — said beside the field. */
export const EDITORIAL_ONLY: Partial<Record<LandingSectionKey, readonly CopyTextField[]>> = {
  hero: ["eyebrow", "strip"],
  collections: ["intro"],
};

/** Per-section hints that a label alone cannot carry. */
export const FIELD_HINTS: Partial<Record<LandingSectionKey, Partial<Record<CopyTextField, string>>>> = {
  hero: {
    eyebrow: "Above the headline.",
    strip: "Separate words with · — for example: Crafted in Cairo · Rare Ingredients.",
  },
  essences: {
    eyebrow: "Shown in the Classic style only — Editorial keeps this row's header to the heading.",
  },
  story: {
    imageAlt: "What the photo shows, for somebody who cannot see it.",
  },
};

/** One field's house wording, in both languages — shown as the placeholder. */
export interface CopyDefault {
  en: string;
  ar: string;
}

export type CopyDefaults = Partial<Record<CopyTextField, CopyDefault>>;
