/**
 * Shared classes for the Home page editor (`/admin/content/landing`).
 *
 * Kept here, not in `globals.css`, because nothing else on the Desk uses them:
 * the editor is the one screen built to the admin mock's three-step layout.
 */

/** One numbered step — a rounded card on stone. */
export const STEP_CARD = "overflow-hidden rounded-xl border border-ground-border bg-stone";

/** The step's number, in a filled circle. */
export const STEP_NUMBER =
  "grid size-7 shrink-0 place-items-center rounded-full bg-ink font-body text-[13px] text-ivory";

export const STEP_TITLE = "font-heading text-[19px] font-normal text-ground";

export const STEP_LEDE = "mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ground-muted";

/** The one action that makes something live. Dark, like the storefront's. */
export const PRIMARY_BUTTON =
  "inline-flex min-h-10 items-center justify-center rounded-md border border-ink bg-ink px-4.5 text-[13px] text-ivory transition-colors duration-300 hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent disabled:pointer-events-none disabled:opacity-40";

export const SECONDARY_BUTTON =
  "inline-flex min-h-10 items-center justify-center rounded-md border border-ground-border bg-ivory px-4.5 text-[13px] text-ground transition-colors duration-300 hover:border-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent disabled:pointer-events-none disabled:opacity-40";

/** A small rounded status pill. */
export const PILL = "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium";
