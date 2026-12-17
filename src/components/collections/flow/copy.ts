import type { Dictionary } from "@/src/lib/i18n/dictionaries/en";
import { interpolate } from "@/src/lib/i18n/interpolate";

type FlowCopy = Dictionary["collectionsFlow"];

/** 0–20 as a word ("Six"); larger numbers as digits. */
export function numberWord(copy: FlowCopy, n: number): string {
  return copy.numbers[n] ?? String(n);
}

/** "Six compositions" / "Two compositions" / "عطران" — with the dual where a language has one. */
export function countPhrase(copy: FlowCopy, n: number): string {
  const form = n === 1 ? copy.counts.one : n === 2 ? copy.counts.two : n <= 10 ? copy.counts.few : copy.counts.many;
  return interpolate(form, { count: numberWord(copy, n) });
}

/** Two digits, as the mockup numbers everything ("03 / 06"). */
export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Upper-case Roman numerals for the house index (I, II, III …). */
export function roman(n: number): string {
  const table: [number, string][] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rest = n;
  let out = "";
  for (const [value, glyph] of table) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

/** The two leading notes of a tier, joined as the mockup prints them. */
export function twoNotes(notes: readonly string[]): string {
  return notes.slice(0, 2).join(" · ");
}

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F]/;

/** True when a word is written in Arabic script (never letter-spaced or upper-cased). */
export function isArabicScript(text: string): boolean {
  return ARABIC_SCRIPT.test(text);
}

/** Display capitals for a Latin name — product names stay Latin and in capitals on /ar too. */
export function displayCaps(text: string): string {
  return isArabicScript(text) ? text : text.toUpperCase();
}
