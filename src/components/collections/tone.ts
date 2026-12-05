/** A band's ground. Light = ivory, dark = obsidian; tokens follow the ground. */
export type EditionTone = "light" | "dark";

export function groundClass(tone: EditionTone): string {
  return tone === "dark" ? "ground-obsidian" : "ground-ivory";
}

/** The page gutters every band shares with the grid. */
export const GUTTER = "px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16";
