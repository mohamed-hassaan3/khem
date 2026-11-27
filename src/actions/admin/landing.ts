"use server";

/**
 * The home page's shape.
 *
 * Order and visibility only — the copy inside each band is edited where that
 * band's records live (Collections, Products, Ingredients, Journal), and the
 * headings between them stay in the typed dictionaries. `/admin/content/landing`
 * says which is which, and that honesty is the screen's main job.
 *
 * Same contract as every action in this directory: `requireAdmin()` first, Zod
 * before the query, the provider's message to the log and a sentence to the
 * editor.
 */

import { requireAdmin } from "@/src/lib/admin/auth";
import { revalidateHome } from "@/src/lib/admin/revalidate";
import {
  HOME_STYLE_LABELS,
  LANDING_SECTION_KEYS,
  SECTION_REGISTRY,
  type LandingSectionKey,
  type SectionCopy,
} from "@/src/lib/landing-sections";
import { toSectionCopy } from "@/src/schemas/db/landing";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import {
  heroShowMediaSchema,
  homeStyleSchema,
  moveSectionSchema,
  newArrivalSchema,
  sectionCopySchema,
  toggleSectionSchema,
  type AdminActionResult,
} from "@/src/schemas/landing";

import { UNCONFIGURED, fieldErrorsFrom, postgresFailure } from "./shared";

/** Switch a band on or off. */
export async function toggleSection(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = toggleSectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { error } = await supabase
    .from("LandingSection")
    .update({ isEnabled: parsed.data.isEnabled, updatedAt: new Date().toISOString() })
    .eq("key", parsed.data.key);

  if (error) {
    console.error(`[admin] toggleSection failed: ${error.message}`);
    return postgresFailure(error, "section");
  }

  console.info(
    `[admin] ${actor.email} turned ${parsed.data.key} ${parsed.data.isEnabled ? "on" : "off"}`,
  );

  await revalidateHome();

  // `slug` is the result contract's identifier field; a section's is its key.
  return {
    ok: true,
    slug: parsed.data.key,
    message: `${SECTION_REGISTRY[parsed.data.key].name} is ${parsed.data.isEnabled ? "showing" : "hidden"}.`,
  };
}

/**
 * Move a band one position up or down.
 *
 * The whole column is rewritten from the resulting list rather than two rows
 * being swapped, which is how `"HeroSlide"` assigns its `sortOrder` too: after
 * any save the stored numbers are exactly the printed positions, so a gap or a
 * duplicate left by an earlier bug heals on the next move instead of persisting.
 *
 * The pinned band is never part of the movable list, so no reordering can put
 * the header's ground in doubt — see `src/lib/landing-sections.ts`.
 */
export async function moveSection(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = moveSectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error: readError } = await supabase
    .from("LandingSection")
    .select("key, sortOrder, isPinned")
    .order("sortOrder");

  if (readError) {
    console.error(`[admin] moveSection read failed: ${readError.message}`);
    return postgresFailure(readError, "section");
  }

  const movable = (data ?? [])
    .filter((row) => !(row as { isPinned: boolean }).isPinned)
    .map((row) => (row as { key: string }).key as LandingSectionKey)
    .filter((key) => LANDING_SECTION_KEYS.includes(key));

  const from = movable.indexOf(parsed.data.key);
  if (from === -1) {
    return { ok: false, message: "That section cannot be moved." };
  }

  const to = from + (parsed.data.direction === "up" ? -1 : 1);
  if (to < 0 || to >= movable.length) {
    // Already at the end of its travel. Not an error — the button should have
    // been disabled — so this reports success without writing.
    return { ok: true, slug: parsed.data.key, message: "Already there." };
  }

  const reordered = [...movable];
  const [moved] = reordered.splice(from, 1);
  reordered.splice(to, 0, moved);

  // Positions start at 1: the pinned hero holds 0 and never moves.
  for (const [index, key] of reordered.entries()) {
    const { error } = await supabase
      .from("LandingSection")
      .update({ sortOrder: index + 1, updatedAt: new Date().toISOString() })
      .eq("key", key);

    if (error) {
      console.error(`[admin] moveSection write failed on ${key}: ${error.message}`);
      return postgresFailure(error, "section");
    }
  }

  console.info(`[admin] ${actor.email} moved ${parsed.data.key} ${parsed.data.direction}`);

  await revalidateHome();

  return {
    ok: true,
    slug: parsed.data.key,
    message: `${SECTION_REGISTRY[parsed.data.key].name} moved ${parsed.data.direction}.`,
  };
}

/**
 * The New Arrival band, saved as one.
 *
 * Two tables, one submit, and deliberately: the featured product lives on
 * `"BoutiqueSetting"` — it is the single answer to "which product is featured"
 * and copying it into the section's settings would create exactly the second
 * source of truth this change exists to avoid. So the column stays put and only
 * its *editor* moved onto this screen. `/admin/settings` no longer offers it.
 *
 * The product is written first. If it fails the band's settings are untouched,
 * which is the harmless order: a saved product with unsaved styling still
 * renders, where saved styling pointing at an unsaved product would not.
 */
export async function updateNewArrival(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = newArrivalSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { featuredProductSlug, ...presentation } = parsed.data;

  const { error: productError } = await supabase
    .from("BoutiqueSetting")
    .update({
      featuredProductSlug: featuredProductSlug ?? null,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", "default");

  if (productError) {
    console.error(`[admin] updateNewArrival product failed: ${productError.message}`);
    return postgresFailure(productError, "section");
  }

  /*
   * Only the fields the chosen media actually uses are stored.
   *
   * A film address left behind by a switch back to FEATURED would be invisible
   * configuration — inert until someone chose FILM again and got a URL they did
   * not type. Clearing it is what keeps the stored row and the screen the same
   * thing.
   */
  const settings = {
    mediaType: presentation.mediaType,
    videoUrl: presentation.mediaType === "FILM" ? presentation.videoUrl : null,
    imageUrl: presentation.mediaType === "IMAGE" ? presentation.imageUrl : null,
    imageAlt: presentation.mediaType === "IMAGE" ? presentation.imageAlt : null,
    showEyebrow: presentation.showEyebrow,
    eyebrow: presentation.eyebrow ?? null,
    showTitle: presentation.showTitle,
    title: presentation.title ?? null,
    showDescription: presentation.showDescription,
    description: presentation.description ?? null,
    showCta: presentation.showCta,
    ctaLabel: presentation.ctaLabel ?? null,
    ctaHref: presentation.ctaHref ?? null,
  };

  /*
   * The band's wording (`settings.copy`, its Arabic overrides) is saved by
   * `updateSectionCopy()` and must survive this write, which replaces the
   * media settings wholesale.
   */
  const current = await readSectionSettings("featured");
  if (!current.ok) return current.result;

  const { error } = await supabase
    .from("LandingSection")
    .update({
      settings: { ...settings, copy: toSectionCopy(current.settings) },
      updatedAt: new Date().toISOString(),
    })
    .eq("key", "featured");

  if (error) {
    console.error(`[admin] updateNewArrival failed: ${error.message}`);
    return postgresFailure(error, "section");
  }

  console.info(`[admin] ${actor.email} saved New Arrival (${presentation.mediaType})`);

  await revalidateHome();

  return { ok: true, slug: "featured", message: "New Arrival saved." };
}

/* ── Helpers ──────────────────────────────────────────────── */

type SettingsRead =
  | { ok: true; settings: Record<string, unknown> }
  | { ok: false; result: AdminActionResult };

/**
 * One section's stored `settings`, raw — so a write that changes one key can
 * put every other key back exactly as it found it.
 */
async function readSectionSettings(key: LandingSectionKey): Promise<SettingsRead> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false, result: UNCONFIGURED };

  const { data, error } = await supabase
    .from("LandingSection")
    .select("settings")
    .eq("key", key)
    .maybeSingle();

  if (error) {
    console.error(`[admin] readSectionSettings(${key}) failed: ${error.message}`);
    return { ok: false, result: postgresFailure(error, "section") };
  }

  const settings = (data as { settings?: unknown } | null)?.settings;
  return {
    ok: true,
    settings:
      settings && typeof settings === "object" && !Array.isArray(settings)
        ? (settings as Record<string, unknown>)
        : {},
  };
}

/** Writes one section's settings and refreshes the home page. */
async function writeSectionSettings(
  key: LandingSectionKey,
  settings: Record<string, unknown>,
): Promise<AdminActionResult | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { error } = await supabase
    .from("LandingSection")
    .update({ settings, updatedAt: new Date().toISOString() })
    .eq("key", key);

  if (error) {
    console.error(`[admin] writeSectionSettings(${key}) failed: ${error.message}`);
    return postgresFailure(error, "section");
  }

  return null;
}

/* ── The style switch ─────────────────────────────────────── */

/**
 * Which home page design visitors see. Nothing else changes: both styles
 * render the same sections from the same records, so switching loses nothing.
 */
export async function setHomeStyle(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = homeStyleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Choose Classic or Editorial.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { error } = await supabase
    .from("BoutiqueSetting")
    .update({ homeStyle: parsed.data.style, updatedAt: new Date().toISOString() })
    .eq("id", "default");

  if (error) {
    console.error(`[admin] setHomeStyle failed: ${error.message}`);
    /*
     * The one failure an editor can meet before the migration has run: the
     * column is not there yet. Say so in words, not in Postgres.
     */
    return {
      ok: false,
      message:
        "The page style could not be saved. The database may need its latest update (0082) — ask a developer.",
    };
  }

  console.info(`[admin] ${actor.email} set the home page style to ${parsed.data.style}`);

  await revalidateHome();

  const label = HOME_STYLE_LABELS[parsed.data.style];
  return { ok: true, slug: parsed.data.style, message: `${label} is now live.` };
}

/* ── The hero's "Text only" ───────────────────────────────── */

/**
 * Hides or shows the first screen's images or film without touching them —
 * `settings.showMedia` on the hero's section row. The media themselves stay in
 * `"HeroSetting"`/`"HeroSlide"`, saved by `saveHero()`.
 */
export async function setHeroShowMedia(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = heroShowMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Choose text only, images or video." };
  }

  const current = await readSectionSettings("hero");
  if (!current.ok) return current.result;

  const failure = await writeSectionSettings("hero", {
    ...current.settings,
    showMedia: parsed.data.showMedia,
  });
  if (failure) return failure;

  console.info(
    `[admin] ${actor.email} set the first screen to ${parsed.data.showMedia ? "show media" : "text only"}`,
  );

  await revalidateHome();

  return {
    ok: true,
    slug: "hero",
    message: parsed.data.showMedia ? "First screen shows its media." : "First screen is text only.",
  };
}

/* ── A section's wording ──────────────────────────────────── */

/**
 * Saves one section's wording — every field at once, as the form shows them.
 *
 * A blank field is *removed* rather than stored empty: no value is what makes
 * the storefront fall back to the house wording. Only `settings.copy` changes;
 * every other key of the row is written back as it was read.
 */
export async function updateSectionCopy(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = sectionCopySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const { key } = parsed.data;

  const copy: SectionCopy = {};
  for (const [field, value] of Object.entries(parsed.data.copy)) {
    if (typeof value === "string" && value.length > 0) {
      copy[field as keyof SectionCopy] = value;
    }
  }

  const current = await readSectionSettings(key);
  if (!current.ok) return current.result;

  const failure = await writeSectionSettings(key, { ...current.settings, copy });
  if (failure) return failure;

  console.info(`[admin] ${actor.email} saved the wording of ${key}`);

  await revalidateHome();

  return {
    ok: true,
    slug: key,
    message: `${SECTION_REGISTRY[key].name} wording saved.`,
  };
}
