import { z } from "zod";

import {
  HOUR_KEYS,
  atmosphereStyle,
  designedPosition,
  flowOrderOf,
  houseStyle,
  stoneDesign,
  sunDesign,
  sunStopCss,
  swatchCss,
  HOUSE_ORDER,
  ROTUNDA_DEFAULT,
  type HouseDoor,
  type HourKey,
  type SunDesignStop,
  type SunStop,
} from "@/src/components/collections/flow/palettes";

/**
 * The admin's overrides of the collection flows' art direction
 * (`prompts/collections-flow-admin.md`).
 *
 * Stored in `"Collection"."flowStyle"` and `"Product"."flowStyle"` (0119), and
 * holding **only what the admin changed**: an absent field means "as designed"
 * (`palettes.ts`). `stripHouseStyle()` / `stripBottleStyle()` drop anything
 * equal to the design before a save, so the column never pins a designed value.
 *
 * Pure — used by the storefront's server components, the admin's server action
 * and the admin panel's live preview alike.
 */

/** `#rgb` or `#rrggbb`, normalised to lower-case `#rrggbb`. Never free text: these values land in CSS. */
export const hexColour = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Use a colour like #c8a96a.")
  .transform((value) => {
    const h = value.slice(1).toLowerCase();
    return `#${h.length === 3 ? h.split("").map((c) => c + c).join("") : h}`;
  });

const position = z.number().int().min(1, "1 or more.").max(999, "999 at most.");
const slug = z.string().trim().min(1).max(120);

export const houseFlowStyleSchema = z
  .object({
    position: position.optional(),
    hidden: z.boolean().optional(),
    atmosphere: hexColour.optional(),
    door: z
      .object({ left: slug.nullable(), centre: slug, right: slug.nullable() })
      .optional(),
  })
  .strict();

export const bottleFlowStyleSchema = z
  .object({
    position: position.optional(),
    /** "none": the design gives an hour and the admin removed it. */
    hour: z.enum([...HOUR_KEYS, "none"]).optional(),
    ink: z.enum(["dark", "light"]).optional(),
    skyTop: hexColour.optional(),
    skyMid: hexColour.optional(),
    skyBottom: hexColour.optional(),
    sun: hexColour.optional(),
    tone: hexColour.optional(),
    stone: hexColour.optional(),
    iridescent: z.boolean().optional(),
    /** The Rotunda's beam and pool for this perfume. */
    light: hexColour.optional(),
  })
  .strict();

export type HouseFlowStyle = z.infer<typeof houseFlowStyleSchema>;
export type BottleFlowStyle = z.infer<typeof bottleFlowStyleSchema>;

/** A stored value, read leniently: anything that does not parse is the design. */
export function parseHouseFlowStyle(raw: unknown, label: string): HouseFlowStyle {
  if (raw === null || raw === undefined) return {};
  const parsed = houseFlowStyleSchema.safeParse(raw);
  if (!parsed.success) {
    console.error(`[flow-style] ignoring invalid Collection.flowStyle for ${label}`);
    return {};
  }
  return parsed.data;
}

export function parseBottleFlowStyle(raw: unknown, label: string): BottleFlowStyle {
  if (raw === null || raw === undefined) return {};
  const parsed = bottleFlowStyleSchema.safeParse(raw);
  if (!parsed.success) {
    console.error(`[flow-style] ignoring invalid Product.flowStyle for ${label}`);
    return {};
  }
  return parsed.data;
}

/* ── Resolving: design + overrides → what the page draws ───────────── */

/** A house as the pages draw it. */
export interface HouseLook {
  ground: string;
  glow: string;
  ratio: number;
  room: string;
  roomFilter: string | null;
  door: HouseDoor | null;
}

export function resolveHouseLook(houseSlug: string, override: HouseFlowStyle = {}): HouseLook {
  const design = houseStyle(houseSlug);
  const atmosphere = override.atmosphere ? atmosphereStyle(override.atmosphere) : null;
  return {
    ground: atmosphere?.ground ?? design.ground,
    glow: atmosphere?.glow ?? design.glow,
    ratio: design.ratio,
    room: atmosphere?.room ?? design.room,
    // The designed filter belongs to the designed room (Gemstone's conic).
    roomFilter: atmosphere ? null : (design.roomFilter ?? null),
    door: override.door ?? design.door ?? null,
  };
}

/** The design, with the admin's Signature fields laid over it. */
export function mergeSunStop(productSlug: string, override: BottleFlowStyle = {}): SunDesignStop {
  const design = sunDesign(productSlug);
  const hour: HourKey | null =
    override.hour === undefined ? design.hour : override.hour === "none" ? null : override.hour;
  return {
    hour,
    ink: override.ink ?? design.ink,
    sky: {
      top: override.skyTop ?? design.sky.top,
      mid: override.skyMid ?? design.sky.mid,
      midAt: design.sky.midAt,
      bottom: override.skyBottom ?? design.sky.bottom,
    },
    // One sun colour from the admin lights both the core and its halo; the
    // designed strengths are kept.
    sun: override.sun ? { ...design.sun, core: override.sun, glow: override.sun } : design.sun,
    tone: override.tone ?? design.tone,
  };
}

/** A bottle's look, as plain strings for the client islands. */
export interface BottleLook extends SunStop {
  /** The stone's light (Gemstone). */
  hue: string;
  swatchDot: string;
  swatchCard: string;
  /** The Rotunda's light (beam, pool, front glow). */
  light: string;
}

export function resolveBottleLook(productSlug: string, override: BottleFlowStyle = {}): BottleLook {
  const stone = {
    hue: override.stone ?? stoneDesign(productSlug).hue,
    iridescent: override.iridescent ?? stoneDesign(productSlug).iridescent,
  };
  return {
    ...sunStopCss(mergeSunStop(productSlug, override)),
    hue: stone.hue,
    swatchDot: swatchCss(stone, "dot"),
    swatchCard: swatchCss(stone, "card"),
    light: override.light ?? ROTUNDA_DEFAULT.light,
  };
}

/** The Rotunda's room colour: the house's atmosphere, else the designed bronze. */
export function rotundaAtmosphere(override: HouseFlowStyle = {}): string {
  return override.atmosphere ?? ROTUNDA_DEFAULT.atmosphere;
}

/* ── Order ──────────────────────────────────────────────────────────── */

export function designedHousePosition(houseSlug: string): number | null {
  return designedPosition(HOUSE_ORDER, houseSlug);
}

export function designedBottlePosition(houseSlug: string, productSlug: string): number | null {
  return designedPosition(flowOrderOf(houseSlug), productSlug);
}

/* ── Saving: keep only what differs from the design ────────────────── */

export function stripHouseStyle(houseSlug: string, input: HouseFlowStyle): HouseFlowStyle {
  const design = houseStyle(houseSlug);
  const out: HouseFlowStyle = {};
  if (input.position !== undefined && input.position !== designedHousePosition(houseSlug)) out.position = input.position;
  if (input.hidden) out.hidden = true;
  if (input.atmosphere) out.atmosphere = input.atmosphere;
  if (input.door) {
    const d = design.door;
    const same = d && d.left === input.door.left && d.centre === input.door.centre && d.right === input.door.right;
    if (!same) out.door = input.door;
  }
  return out;
}

export function stripBottleStyle(houseSlug: string, productSlug: string, input: BottleFlowStyle): BottleFlowStyle {
  const sun = sunDesign(productSlug);
  const stone = stoneDesign(productSlug);
  const out: BottleFlowStyle = {};
  if (input.position !== undefined && input.position !== designedBottlePosition(houseSlug, productSlug)) {
    out.position = input.position;
  }
  if (input.hour !== undefined && input.hour !== (sun.hour ?? "none")) out.hour = input.hour;
  if (input.ink !== undefined && input.ink !== sun.ink) out.ink = input.ink;
  if (input.skyTop !== undefined && input.skyTop !== sun.sky.top) out.skyTop = input.skyTop;
  if (input.skyMid !== undefined && input.skyMid !== sun.sky.mid) out.skyMid = input.skyMid;
  if (input.skyBottom !== undefined && input.skyBottom !== sun.sky.bottom) out.skyBottom = input.skyBottom;
  // The design's sun has two colours; one picker stands for it, showing the core.
  if (input.sun !== undefined && input.sun !== sun.sun.core) out.sun = input.sun;
  if (input.tone !== undefined && input.tone !== sun.tone) out.tone = input.tone;
  if (input.stone !== undefined && input.stone !== stone.hue) out.stone = input.stone;
  if (input.iridescent !== undefined && input.iridescent !== stone.iridescent) out.iridescent = input.iridescent;
  if (input.light !== undefined && input.light !== ROTUNDA_DEFAULT.light) out.light = input.light;
  return out;
}

/** `{}` is stored as NULL: "as designed". */
export function toColumn<T extends object>(style: T): T | null {
  return Object.keys(style).length === 0 ? null : style;
}
