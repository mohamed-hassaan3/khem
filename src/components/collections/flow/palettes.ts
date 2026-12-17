/**
 * The collection flows' designed art direction (`prompts/collections-bottle-flow.md`).
 *
 * Values are the approved mockup's, one for one
 * (`prompts/collections-bottle-flow.mockup.html`), kept as *data* so the admin
 * can override them field by field (`prompts/collections-flow-admin.md`,
 * `src/lib/collections/flow-style.ts`). The CSS is built from the data by the
 * functions at the bottom of each section, and builds exactly the strings the
 * mockup used.
 *
 * Pure: imported by the server (resolving a page's looks) and by the admin
 * panel (showing the design beside each override).
 */

/* ── Shared ─────────────────────────────────────────────────────────── */

/** `#rrggbb` → `r,g,b`. */
export function rgbOf(hex: string): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = Number.parseInt(full, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

/** `0.95` → `.95`, as the mockup writes alphas. */
function alpha(a: number): string {
  return String(a).replace(/^0(?=\.)/, "");
}

function rgba(hex: string, a: number): string {
  return `rgba(${rgbOf(hex)},${alpha(a)})`;
}

/* ── The houses (/collections) ─────────────────────────────────────── */

/** The houses in the order the mockup shows them; any other follows by `sortOrder`. */
export const HOUSE_ORDER: readonly string[] = ["signature", "gemstone", "noir"];

export interface HouseDoor {
  left: string | null;
  centre: string;
  right: string | null;
}

export interface HouseStyle {
  /** The stage ground on `/collections`. */
  ground: string;
  /** The halo behind the middle bottles. */
  glow: string;
  /** The bottle's width ÷ height, used to keep neighbours apart. */
  ratio: number;
  /** The arched door's room. */
  room: string;
  roomFilter?: string;
  /** The three bottles of the door (null = empty side). */
  door?: HouseDoor;
}

export const HOUSE_STYLE: Record<string, HouseStyle> = {
  signature: {
    ground: "radial-gradient(ellipse 60% 70% at 66% 62%, #5a4426 0%, #2a2014 45%, #0d0d0d 85%)",
    glow: "rgba(230,196,130,.30)",
    ratio: 0.36,
    room: "radial-gradient(ellipse 80% 60% at 50% 40%, #6b5130, #2b2115 60%, #121215)",
    door: { left: "sunlit-citrine", centre: "onyx-night", right: "crimson-sun" },
  },
  gemstone: {
    ground:
      "radial-gradient(ellipse 30% 50% at 50% 60%, rgba(43,79,168,.45), transparent 70%), radial-gradient(ellipse 30% 50% at 75% 55%, rgba(31,138,91,.35), transparent 70%), radial-gradient(ellipse 30% 50% at 92% 65%, rgba(199,119,42,.35), transparent 70%), #0b0d10",
    glow: "rgba(120,150,220,.22)",
    ratio: 0.47,
    room: "conic-gradient(from 200deg at 50% 38%, #2b4fa8, #2fb5ad, #1f8a5b, #c7772a, #8e7fb7, #2b4fa8)",
    roomFilter: "saturate(.7) brightness(.55)",
    door: { left: "lapis", centre: "emerald", right: "amber" },
  },
  noir: {
    ground: "radial-gradient(circle at 66% 48%, rgba(200,169,106,.20) 0, rgba(200,169,106,.06) 18%, transparent 34%), #050505",
    glow: "rgba(200,169,106,.22)",
    ratio: 0.52,
    room: "radial-gradient(circle at 50% 34%, rgba(200,169,106,.25), #0a0a0a 46%)",
    door: { left: "mendesian", centre: "kyphi", right: null },
  },
};

export const HOUSE_FALLBACK: HouseStyle = {
  ground: "radial-gradient(ellipse 60% 70% at 66% 62%, #3a2f22 0%, #1a1611 45%, #0d0d0d 85%)",
  glow: "rgba(200,169,106,.22)",
  ratio: 0.42,
  room: "radial-gradient(ellipse 80% 60% at 50% 40%, #4a3b26, #1d1710 60%, #121215)",
};

/** The designed style of a house (no admin overrides). */
export function houseStyle(slug: string): HouseStyle {
  return HOUSE_STYLE[slug] ?? HOUSE_FALLBACK;
}

/**
 * A house's ground, glow and door room built from one atmosphere colour — the
 * admin's override (Signature's formulas, the colour standing in for its
 * bronze). Only ever called with a validated `#rrggbb`.
 */
export function atmosphereStyle(hex: string): Pick<HouseStyle, "ground" | "glow" | "room"> {
  return {
    ground: `radial-gradient(ellipse 60% 70% at 66% 62%, ${hex} 0%, color-mix(in srgb, ${hex} 45%, #0d0d0d) 45%, #0d0d0d 85%)`,
    glow: `color-mix(in srgb, color-mix(in srgb, ${hex} 60%, #ffffff) 30%, transparent)`,
    room: `radial-gradient(ellipse 80% 60% at 50% 40%, color-mix(in srgb, ${hex} 88%, #ffffff), color-mix(in srgb, ${hex} 45%, #0d0d0d) 60%, #121215)`,
  };
}

/* ── Signature: the sun's path ─────────────────────────────────────── */

export const HOUR_KEYS = ["dawn", "morning", "noon", "afternoon", "sunset", "night"] as const;
export type HourKey = (typeof HOUR_KEYS)[number];

export interface SkyDesign {
  top: string;
  mid: string;
  /** Where the middle colour sits, in % (the mockup tuned it per sky). */
  midAt: number;
  bottom: string;
}

export interface SunDesign {
  core: string;
  coreAlpha: number;
  glow: string;
  glowAlpha: number;
}

export interface SunDesignStop {
  hour: HourKey | null;
  /** "dark" ink on bright skies, "light" (ivory) at sunset and night. */
  ink: "dark" | "light";
  sky: SkyDesign;
  sun: SunDesign;
  /** The scene card's ground under the path. */
  tone: string;
}

/** As the pages draw it: CSS, ready to set. */
export interface SunStop {
  hour: HourKey | null;
  ink: "dark" | "light";
  sky: string;
  sun: string;
  tone: string;
}

/** Dawn to night — the order the bottles walk the arc. */
export const SUN_PATH: Record<string, SunDesignStop> = {
  "ivory-temple": {
    hour: "dawn",
    ink: "dark",
    sky: { top: "#f3e7d2", mid: "#ecd6b0", midAt: 46, bottom: "#d9b98a" },
    sun: { core: "#fff8e6", coreAlpha: 0.95, glow: "#ffecc8", glowAlpha: 0.45 },
    tone: "#3a2f22",
  },
  "sunlit-citrine": {
    hour: "morning",
    ink: "dark",
    sky: { top: "#f6dd9a", mid: "#ebbf5c", midAt: 50, bottom: "#c98f2e" },
    sun: { core: "#fff6d6", coreAlpha: 0.95, glow: "#ffdc82", glowAlpha: 0.5 },
    tone: "#3d2e14",
  },
  "silk-serenity": {
    hour: "noon",
    ink: "dark",
    sky: { top: "#e8ecea", mid: "#cfdcd9", midAt: 50, bottom: "#a9bfbd" },
    sun: { core: "#ffffff", coreAlpha: 0.95, glow: "#e6f4f2", glowAlpha: 0.5 },
    tone: "#22302f",
  },
  "desert-lily": {
    hour: "afternoon",
    ink: "dark",
    sky: { top: "#f1dcd2", mid: "#e2b4a2", midAt: 52, bottom: "#c88b78" },
    sun: { core: "#fff0e8", coreAlpha: 0.95, glow: "#f6c8b8", glowAlpha: 0.5 },
    tone: "#3b2620",
  },
  "crimson-sun": {
    hour: "sunset",
    ink: "light",
    sky: { top: "#3a0f0c", mid: "#8e2f1f", midAt: 45, bottom: "#d26a2a" },
    sun: { core: "#ffbe6e", coreAlpha: 0.9, glow: "#e25c28", glowAlpha: 0.45 },
    tone: "#3a1410",
  },
  "onyx-night": {
    hour: "night",
    ink: "light",
    sky: { top: "#05070f", mid: "#0d1428", midAt: 55, bottom: "#1b2236" },
    sun: { core: "#e6e2d2", coreAlpha: 0.55, glow: "#8c96b4", glowAlpha: 0.18 },
    tone: "#10141f",
  },
};

export const SUN_FALLBACK: SunDesignStop = {
  hour: null,
  ink: "dark",
  sky: { top: "#f1e6d3", mid: "#e3cfa6", midAt: 50, bottom: "#cfae78" },
  sun: { core: "#fff6e2", coreAlpha: 0.95, glow: "#f0d6a0", glowAlpha: 0.45 },
  tone: "#33291d",
};

/** The designed stop of a perfume (no admin overrides). */
export function sunDesign(slug: string): SunDesignStop {
  return SUN_PATH[slug] ?? SUN_FALLBACK;
}

export function skyCss(sky: SkyDesign): string {
  return `linear-gradient(180deg,${sky.top} 0%,${sky.mid} ${sky.midAt}%,${sky.bottom} 100%)`;
}

export function sunCss(sun: SunDesign): string {
  return `radial-gradient(closest-side,${rgba(sun.core, sun.coreAlpha)},${rgba(sun.glow, sun.glowAlpha)} 45%,transparent)`;
}

export function sunStopCss(stop: SunDesignStop): SunStop {
  return { hour: stop.hour, ink: stop.ink, sky: skyCss(stop.sky), sun: sunCss(stop.sun), tone: stop.tone };
}

/* ── Gemstone: the vitrine ─────────────────────────────────────────── */

/**
 * The stones as the vitrine lights them. Brighter than `GEM_HUE`
 * (`src/lib/collections/gems.ts`), which the stone selector and posters keep:
 * this light passes through clear glass onto black, and was tuned for that.
 */
export const VITRINE_ORDER: readonly string[] = ["lapis", "turquoise", "amber", "emerald", "sapphire", "opal"];

export interface StoneDesign {
  hue: string;
  /** Opal: drawn as a play of colour rather than one flat swatch. */
  iridescent: boolean;
}

export const VITRINE_HUE: Record<string, string> = {
  lapis: "#2b4fa8",
  turquoise: "#2fb5ad",
  amber: "#c7772a",
  emerald: "#1f8a5b",
  sapphire: "#30449a",
  opal: "#9a8fc4",
};

export const VITRINE_FALLBACK = "#c8a96a";

/** The designed stone of a perfume (no admin overrides). */
export function stoneDesign(slug: string): StoneDesign {
  return { hue: VITRINE_HUE[slug] ?? VITRINE_FALLBACK, iridescent: slug === "opal" };
}

/** The swatch drawn for a stone: iridescent stones shimmer, every other is flat. */
export function swatchCss(stone: StoneDesign, shape: "dot" | "card"): string {
  if (stone.iridescent) {
    return shape === "dot"
      ? "conic-gradient(#f5d0e6,#c9e7f5,#f7efc4,#d4c7f2,#f5d0e6)"
      : "linear-gradient(135deg,#f5d0e6,#c9e7f5,#f7efc4)";
  }
  return stone.hue;
}

/* ── The Rotunda: any collection without an opening of its own ─────── */

/** `prompts/collections-rotunda.md`: a warm bronze room, KHEM-gold light, until the admin chooses. */
export const ROTUNDA_DEFAULT = { atmosphere: "#3a3226", light: "#c8a96a" } as const;

/* ── Order ──────────────────────────────────────────────────────────── */

/** Noir: Kyphi is chapter I, Mendesian II — as the mockup numbers them. */
export const NOIR_ORDER: readonly string[] = ["kyphi", "mendesian"];

/** The designed order each house shows its bottles in. */
export function flowOrderOf(houseSlug: string): readonly string[] {
  if (houseSlug === "signature") return Object.keys(SUN_PATH);
  if (houseSlug === "gemstone") return VITRINE_ORDER;
  if (houseSlug === "noir") return NOIR_ORDER;
  return [];
}

/** The designed 1-based position of a slug, or null when the design does not place it. */
export function designedPosition(designed: readonly string[], slug: string): number | null {
  const at = designed.indexOf(slug);
  return at === -1 ? null : at + 1;
}

/**
 * `items` in flow order. Everything the admin has not placed keeps the design's
 * order (then the incoming order, for anything the design does not name); each
 * item the admin placed is then put at exactly that place (1 = first), lowest
 * position first. So "Signature: 3" makes Signature the third house, whatever
 * the design said about the others.
 */
export function orderByPosition<T extends { slug: string }>(
  items: readonly T[],
  designed: readonly string[],
  positions: ReadonlyMap<string, number> = new Map(),
): T[] {
  const late = 10_000;
  const designedRank = (slug: string) => designedPosition(designed, slug) ?? late;
  const indexed = items.map((item, index) => ({ item, index }));
  const byDesign = (a: { item: T; index: number }, b: { item: T; index: number }) =>
    designedRank(a.item.slug) - designedRank(b.item.slug) || a.index - b.index;

  const out = indexed.filter(({ item }) => !positions.has(item.slug)).sort(byDesign).map(({ item }) => item);
  const placed = indexed
    .filter(({ item }) => positions.has(item.slug))
    .sort((a, b) => positions.get(a.item.slug)! - positions.get(b.item.slug)! || byDesign(a, b));
  for (const { item } of placed) {
    out.splice(Math.min(positions.get(item.slug)! - 1, out.length), 0, item);
  }
  return out;
}
