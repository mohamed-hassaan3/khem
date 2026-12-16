/**
 * Does this English text need an Arabic twin? (Stage 9.2,
 * prompts/admin-website-redesign.md)
 *
 * Only words do. A figure ("300+", "2025"), an email address, a link or a phone
 * number reads the same on the Arabic site, so its empty `_ar` field is correct
 * and must not be reported as missing. Shared by the row editor's chips and the
 * Story pages overview, so both count the same way.
 */
export function needsArabic(english: unknown): boolean {
  if (typeof english !== "string") return false;
  const text = english.trim();
  if (!/\p{L}/u.test(text)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return false;
  if (/^(https?:\/\/|mailto:|tel:|\/)\S*$/i.test(text)) return false;
  return true;
}
