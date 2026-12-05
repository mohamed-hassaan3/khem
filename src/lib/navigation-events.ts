/**
 * Fired on `window` when a client-side navigation to another page begins
 * (`<LocaleLink onNavigate>`), so `<NavigationProgress>` can show the loader at
 * the foot of the screen. One name, shared, so the two cannot drift.
 */
export const NAVIGATION_START_EVENT = "khem:navigation-start";
