/**
 * The Gemstone stones' colours — one fixed hue per product slug, as in the
 * mockup. The selector's facet and the colour poster both read these, so a
 * stone is one colour wherever it is drawn. An unknown stone takes gold.
 */
export const GEM_HUE: Record<string, string> = {
  sapphire: "#1d3466",
  lapis: "#2b4c9b",
  amber: "#a8631a",
  emerald: "#1e6a4c",
  turquoise: "#2a8f8c",
  opal: "linear-gradient(150deg, #efe9f4, #cfe4e6 45%, #f2dcc8)",
};

export const GEM_FALLBACK = "var(--color-gold-deep)";

export function gemHue(slug: string): string {
  return GEM_HUE[slug] ?? GEM_FALLBACK;
}
