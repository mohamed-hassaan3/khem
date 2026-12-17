/**
 * The collection flows' fixed art direction (`prompts/collections-bottle-flow.md`).
 *
 * Values are the approved mockup's, one for one
 * (`prompts/collections-bottle-flow.mockup.html`). They are presentation, not
 * catalogue data: a product the admin adds later and that is missing here takes
 * the fallback, so a new bottle is never unstyled — it is only plainer.
 */

/** The houses in the order the mockup shows them; any other follows by `sortOrder`. */
export const HOUSE_ORDER: readonly string[] = ["signature", "gemstone", "noir"];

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
  /** The three bottles of the door: left, centre, right (null = empty side). */
  door?: readonly [string | null, string, string | null];
}

export const HOUSE_STYLE: Record<string, HouseStyle> = {
  signature: {
    ground: "radial-gradient(ellipse 60% 70% at 66% 62%, #5a4426 0%, #2a2014 45%, #0d0d0d 85%)",
    glow: "rgba(230,196,130,.30)",
    ratio: 0.36,
    room: "radial-gradient(ellipse 80% 60% at 50% 40%, #6b5130, #2b2115 60%, #121215)",
    door: ["sunlit-citrine", "onyx-night", "crimson-sun"],
  },
  gemstone: {
    ground:
      "radial-gradient(ellipse 30% 50% at 50% 60%, rgba(43,79,168,.45), transparent 70%), radial-gradient(ellipse 30% 50% at 75% 55%, rgba(31,138,91,.35), transparent 70%), radial-gradient(ellipse 30% 50% at 92% 65%, rgba(199,119,42,.35), transparent 70%), #0b0d10",
    glow: "rgba(120,150,220,.22)",
    ratio: 0.47,
    room: "conic-gradient(from 200deg at 50% 38%, #2b4fa8, #2fb5ad, #1f8a5b, #c7772a, #8e7fb7, #2b4fa8)",
    roomFilter: "saturate(.7) brightness(.55)",
    door: ["lapis", "emerald", "amber"],
  },
  noir: {
    ground: "radial-gradient(circle at 66% 48%, rgba(200,169,106,.20) 0, rgba(200,169,106,.06) 18%, transparent 34%), #050505",
    glow: "rgba(200,169,106,.22)",
    ratio: 0.52,
    room: "radial-gradient(circle at 50% 34%, rgba(200,169,106,.25), #0a0a0a 46%)",
    door: ["mendesian", "kyphi", null],
  },
};

export const HOUSE_FALLBACK: HouseStyle = {
  ground: "radial-gradient(ellipse 60% 70% at 66% 62%, #3a2f22 0%, #1a1611 45%, #0d0d0d 85%)",
  glow: "rgba(200,169,106,.22)",
  ratio: 0.42,
  room: "radial-gradient(ellipse 80% 60% at 50% 40%, #4a3b26, #1d1710 60%, #121215)",
};

export function houseStyle(slug: string): HouseStyle {
  return HOUSE_STYLE[slug] ?? HOUSE_FALLBACK;
}

/* ── Signature: the sun's path ─────────────────────────────────────── */

export type HourKey = "dawn" | "morning" | "noon" | "afternoon" | "sunset" | "night";

export interface SunStop {
  hour: HourKey | null;
  /** "dark" ink on bright skies, "light" (ivory) at sunset and night. */
  ink: "dark" | "light";
  sky: string;
  sun: string;
  /** The scene card's ground under the path. */
  tone: string;
}

/** Dawn to night — the order the bottles walk the arc. */
export const SUN_PATH: Record<string, SunStop> = {
  "ivory-temple": {
    hour: "dawn",
    ink: "dark",
    sky: "linear-gradient(180deg,#f3e7d2 0%,#ecd6b0 46%,#d9b98a 100%)",
    sun: "radial-gradient(closest-side,rgba(255,248,230,.95),rgba(255,236,200,.45) 45%,transparent)",
    tone: "#3a2f22",
  },
  "sunlit-citrine": {
    hour: "morning",
    ink: "dark",
    sky: "linear-gradient(180deg,#f6dd9a 0%,#ebbf5c 50%,#c98f2e 100%)",
    sun: "radial-gradient(closest-side,rgba(255,246,214,.95),rgba(255,220,130,.5) 45%,transparent)",
    tone: "#3d2e14",
  },
  "silk-serenity": {
    hour: "noon",
    ink: "dark",
    sky: "linear-gradient(180deg,#e8ecea 0%,#cfdcd9 50%,#a9bfbd 100%)",
    sun: "radial-gradient(closest-side,rgba(255,255,255,.95),rgba(230,244,242,.5) 45%,transparent)",
    tone: "#22302f",
  },
  "desert-lily": {
    hour: "afternoon",
    ink: "dark",
    sky: "linear-gradient(180deg,#f1dcd2 0%,#e2b4a2 52%,#c88b78 100%)",
    sun: "radial-gradient(closest-side,rgba(255,240,232,.95),rgba(246,200,184,.5) 45%,transparent)",
    tone: "#3b2620",
  },
  "crimson-sun": {
    hour: "sunset",
    ink: "light",
    sky: "linear-gradient(180deg,#3a0f0c 0%,#8e2f1f 45%,#d26a2a 100%)",
    sun: "radial-gradient(closest-side,rgba(255,190,110,.9),rgba(226,92,40,.45) 45%,transparent)",
    tone: "#3a1410",
  },
  "onyx-night": {
    hour: "night",
    ink: "light",
    sky: "linear-gradient(180deg,#05070f 0%,#0d1428 55%,#1b2236 100%)",
    sun: "radial-gradient(closest-side,rgba(230,226,210,.55),rgba(140,150,180,.18) 45%,transparent)",
    tone: "#10141f",
  },
};

export const SUN_FALLBACK: SunStop = {
  hour: null,
  ink: "dark",
  sky: "linear-gradient(180deg,#f1e6d3 0%,#e3cfa6 50%,#cfae78 100%)",
  sun: "radial-gradient(closest-side,rgba(255,246,226,.95),rgba(240,214,160,.45) 45%,transparent)",
  tone: "#33291d",
};

export function sunStop(slug: string): SunStop {
  return SUN_PATH[slug] ?? SUN_FALLBACK;
}

/* ── Gemstone: the vitrine ─────────────────────────────────────────── */

/**
 * The stones as the vitrine lights them. Brighter than `GEM_HUE`
 * (`src/lib/collections/gems.ts`), which the stone selector and posters keep:
 * this light passes through clear glass onto black, and was tuned for that.
 */
export const VITRINE_ORDER: readonly string[] = ["lapis", "turquoise", "amber", "emerald", "sapphire", "opal"];

export const VITRINE_HUE: Record<string, string> = {
  lapis: "#2b4fa8",
  turquoise: "#2fb5ad",
  amber: "#c7772a",
  emerald: "#1f8a5b",
  sapphire: "#30449a",
  opal: "#9a8fc4",
};

export const VITRINE_FALLBACK = "#c8a96a";

/** The swatch drawn for a stone: opal is iridescent, every other stone flat. */
export function stoneSwatch(slug: string, shape: "dot" | "card"): string {
  if (slug === "opal") {
    return shape === "dot"
      ? "conic-gradient(#f5d0e6,#c9e7f5,#f7efc4,#d4c7f2,#f5d0e6)"
      : "linear-gradient(135deg,#f5d0e6,#c9e7f5,#f7efc4)";
  }
  return VITRINE_HUE[slug] ?? VITRINE_FALLBACK;
}

export function stoneHue(slug: string): string {
  return VITRINE_HUE[slug] ?? VITRINE_FALLBACK;
}

/** Noir: Kyphi is chapter I, Mendesian II — as the mockup numbers them. */
export const NOIR_ORDER: readonly string[] = ["kyphi", "mendesian"];

/** The order each house shows its bottles in, wherever its bottles are drawn. */
export function flowOrderOf(houseSlug: string): readonly string[] {
  if (houseSlug === "signature") return Object.keys(SUN_PATH);
  if (houseSlug === "gemstone") return VITRINE_ORDER;
  if (houseSlug === "noir") return NOIR_ORDER;
  return [];
}

/** `items` in the order `slugs` names; any not named keep their order after. */
export function orderBySlugs<T extends { slug: string }>(items: readonly T[], slugs: readonly string[]): T[] {
  const rank = (slug: string) => {
    const at = slugs.indexOf(slug);
    return at === -1 ? slugs.length : at;
  };
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item.slug) - rank(b.item.slug) || a.index - b.index)
    .map(({ item }) => item);
}
