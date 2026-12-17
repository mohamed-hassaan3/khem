/**
 * The mist openings' designed colours (`prompts/mist-openings.md`), one set per
 * accord, keyed by `accordKey()` — the lower-cased name a hair mist, a body mist
 * and their perfume share. Values are the approved mockup's
 * (`prompts/mist-openings.mockup.html`).
 *
 * - `tint`  — the strands, mist and halo in the dark (Hair Mist, The Threshold)
 * - `atmos` — the dark room's colour behind them
 * - `room`  — the lit room inside a body mist's arched pane (The Hammam)
 *
 * Pure: no React, no DOM. An accord not listed takes KHEM gold and warm stone.
 */
export interface MistLook {
  tint: string;
  atmos: string;
  room: string;
}

export const MIST_LOOKS: Record<string, MistLook> = {
  "ivory temple": { tint: "#e8d39e", atmos: "#3a2e1b", room: "#ead6ab" },
  "onyx night": { tint: "#c4894a", atmos: "#22180f", room: "#8a7258" },
  "silk serenity": { tint: "#a3d4cb", atmos: "#132b2b", room: "#c9e2dc" },
  "sunlit citrine": { tint: "#eba73c", atmos: "#3b230b", room: "#f0c27c" },
};

export const MIST_FALLBACK: MistLook = { tint: "#c8a96a", atmos: "#2c2419", room: "#e2d3b4" };

/** The designed colours of the accord a mist belongs to. */
export function mistLook(accord: string): MistLook {
  return MIST_LOOKS[accord] ?? MIST_FALLBACK;
}
