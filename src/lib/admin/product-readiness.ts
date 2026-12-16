/**
 * "Ready to sell" — what a product still needs, in one place.
 *
 * (prompts/admin-catalogue-redesign.md, Stage 8.) Shared by the Products list
 * (the four dots) and the product editor (the checklist), so both always tell
 * the same story. Owner's decision: these **warn**, they never block going
 * live.
 *
 * Pure: no database, no React. It reads the row the caller already has.
 */

import { LOW_STOCK_THRESHOLD } from "@/src/lib/inventory";

export type ReadinessLevel = "ok" | "warn" | "missing";

export interface ReadinessCheck {
  key: "cost" | "photos" | "stock" | "arabic";
  label: string;
  level: ReadinessLevel;
  /** One short sentence for a tooltip or the checklist. */
  detail: string;
}

/** The fields the checks read; any wider product row satisfies it. */
export interface ReadinessInput {
  costInCents: number | null;
  inventoryOnline: number;
  imageCount: number;
  /** English text with its Arabic twin; a pair is checked only when English is set. */
  textPairs: readonly { label: string; en: string | null; ar: string | null }[];
  /** Lists (notes, set contents) with their Arabic twins. */
  listPairs: readonly { label: string; en: readonly string[]; ar: readonly string[] | null }[];
}

/** Below this many photos a product page looks thin. Perfumes carry four. */
export const MIN_PHOTOS = 3;

const blank = (value: string | null | undefined) => !value || value.trim() === "";

export function productReadiness(input: ReadinessInput): ReadinessCheck[] {
  const missingArabic = [
    ...input.textPairs.filter((pair) => !blank(pair.en) && blank(pair.ar)).map((pair) => pair.label),
    ...input.listPairs
      .filter((pair) => {
        const english = pair.en.filter((item) => !blank(item));
        if (english.length === 0) return false;
        const arabic = (pair.ar ?? []).filter((item) => !blank(item));
        return arabic.length < english.length;
      })
      .map((pair) => pair.label),
  ];

  return [
    input.costInCents && input.costInCents > 0
      ? { key: "cost", label: "Cost price", level: "ok", detail: "Set — profit shows in Finance." }
      : { key: "cost", label: "Cost price", level: "missing", detail: "Not set — Finance cannot show profit for this bottle." },
    input.imageCount >= MIN_PHOTOS
      ? { key: "photos", label: "Photos", level: "ok", detail: `${input.imageCount} photos.` }
      : input.imageCount === 0
        ? { key: "photos", label: "Photos", level: "missing", detail: "No photos." }
        : { key: "photos", label: "Photos", level: "warn", detail: `Only ${input.imageCount} — ${MIN_PHOTOS} or more look best.` },
    input.inventoryOnline <= 0
      ? { key: "stock", label: "Stock", level: "missing", detail: "Sold out on the shop." }
      : input.inventoryOnline < LOW_STOCK_THRESHOLD
        ? { key: "stock", label: "Stock", level: "warn", detail: `Only ${input.inventoryOnline} left.` }
        : { key: "stock", label: "Stock", level: "ok", detail: `${input.inventoryOnline} in stock.` },
    missingArabic.length === 0
      ? { key: "arabic", label: "Arabic", level: "ok", detail: "Every text has its Arabic." }
      : { key: "arabic", label: "Arabic", level: "warn", detail: `Missing Arabic: ${missingArabic.join(", ")}.` },
  ];
}

/** True when anything is not "ok" — the "Needs attention" filter. */
export function needsAttention(checks: readonly ReadinessCheck[]): boolean {
  return checks.some((check) => check.level !== "ok");
}
