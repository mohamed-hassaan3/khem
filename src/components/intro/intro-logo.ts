/**
 * The intro artwork's `sizes`, shared by the `<Image>` in `<CinematicIntro>`
 * and the home route's preload (`<IntroLogoPreload>`).
 *
 * The two must agree exactly: the browser matches a preload to an `<img>` by
 * the candidate it selects from `srcset` + `sizes`, so any drift between them
 * means the artwork is downloaded twice. Matches the `--khem-intro-w` clamps in
 * `globals.css`; the intrinsic 2000x1089 comes from the static import, so the
 * box exists at its final size before a byte of the artwork has arrived.
 */
export const INTRO_LOGO_SIZES = "(min-width: 768px) 520px, 62vw";
