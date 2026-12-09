/**
 * A bottle cut-out, cropped to the glass.
 *
 * Cut-outs are uploaded as the generator exports them: the bottle in the middle
 * of a large transparent canvas. Onyx Night's is 922×1152 with the glass in a
 * 302×738 box — so any slot sized to the *file* drew a bottle a third of the
 * size it was given (the sticky bar's "transparent bottle" was ~18px wide).
 *
 * Cloudinary's `e_trim` crops transparent edges on delivery, so the image the
 * optimizer fetches is the glass and nothing else, and `h-…` on the element is
 * the bottle's real height. Any other host is returned untouched — the slot
 * still renders, only less tightly. Idempotent: a URL already carrying
 * `e_trim` is not trimmed twice.
 */
const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;

export function trimmedCutoutUrl(url: string): string {
  const match = CLOUDINARY_UPLOAD.exec(url);
  if (!match) return url;
  const [, base, rest] = match;
  if (rest.startsWith("e_trim/") || rest.includes(",e_trim") || rest.includes("e_trim,")) return url;
  return `${base}e_trim/${rest}`;
}
