/**
 * The bands of `/`, as a closed set.
 *
 * `supabase/sql/0043_landing_sections.sql` stores which bands are on and in
 * what order; this file is the other half of that bargain — it says what each
 * key *is*. A row whose key is not here cannot be drawn, and a key here with no
 * row cannot be switched off, so the check constraint in that migration names
 * exactly the keys below and the two are edited together.
 *
 * ## Ground, and why it is declared rather than discovered
 *
 * Each band paints its own ground, and the page alternates ivory and sand so
 * neither runs twice in a row by accident. Recording it here lets the dashboard
 * warn about an ordering that puts two sand bands together — a judgement the
 * renderer cannot make, because by the time it runs the order is already fixed.
 *
 * The hero is the exception that matters: it decides the *header's* ground
 * through `<NavGround>`, so it is pinned first. See the migration's header for
 * what moving it would break.
 */

/** Every band, in the order the page shipped with. */
export const LANDING_SECTION_KEYS = [
  "hero",
  "collections",
  "essences",
  "story",
  "craft",
  "featured",
  "ingredients",
  "journal",
  "testimonials",
  "newsletter",
] as const;

export type LandingSectionKey = (typeof LANDING_SECTION_KEYS)[number];

/** The ground a band paints, for the dashboard's rhythm hint. */
export type SectionGround = "ivory" | "sand" | "photograph";

export interface SectionMeta {
  /** What the dashboard calls it — plain words a new editor recognises. */
  name: string;
  /** One line: what the section shows and where its items come from. */
  source: string;
  /**
   * When the section's *items* are edited on another Desk page, that page —
   * an app path (no locale) and the words for the link. `null` when everything
   * the section shows is edited on the Home page itself.
   */
  sourceHref: string | null;
  sourceLabel: string | null;
  ground: SectionGround;
  /** Pinned bands render first and are offered no move control. */
  isPinned: boolean;
}

export const SECTION_REGISTRY: Record<LandingSectionKey, SectionMeta> = {
  hero: {
    name: "First screen",
    source: "Always first · edited in step 2",
    sourceHref: null,
    sourceLabel: null,
    ground: "photograph",
    isPinned: true,
  },
  collections: {
    name: "Collections",
    source: "Featured collections",
    sourceHref: "/admin/collections",
    sourceLabel: "Catalogue → Collections",
    ground: "sand",
    isPinned: false,
  },
  essences: {
    name: "Best Sellers",
    source: "Products marked best seller",
    sourceHref: "/admin/products",
    sourceLabel: "Catalogue → Products",
    ground: "ivory",
    isPinned: false,
  },
  story: {
    name: "Our Heritage",
    source: "Image, heading and two paragraphs · all edited here",
    sourceHref: null,
    sourceLabel: null,
    ground: "sand",
    isPinned: false,
  },
  craft: {
    name: "The Craft",
    source: "Heading and four pillars · all edited here",
    sourceHref: null,
    sourceLabel: null,
    ground: "ivory",
    isPinned: false,
  },
  featured: {
    name: "New Arrival",
    source: "One product, its photo or film, and its words · edited here",
    sourceHref: null,
    sourceLabel: null,
    ground: "photograph",
    isPinned: false,
  },
  ingredients: {
    name: "Ingredients",
    source: "Ingredients",
    sourceHref: "/admin/content/ingredients",
    sourceLabel: "Content → Ingredients",
    ground: "sand",
    isPinned: false,
  },
  journal: {
    name: "Journal",
    source: "Newest three stories",
    sourceHref: "/admin/journal",
    sourceLabel: "Journal",
    ground: "ivory",
    isPinned: false,
  },
  testimonials: {
    name: "Testimonials",
    source: "Quotes",
    sourceHref: "/admin/content/world/testimonials",
    sourceLabel: "Content → World of KHEM → Testimonials",
    ground: "ivory",
    isPinned: false,
  },
  newsletter: {
    name: "Newsletter",
    source: "Sign-up form · sign-ups land in",
    sourceHref: "/admin/newsletter",
    sourceLabel: "Marketing → Subscribers",
    ground: "sand",
    isPinned: false,
  },
};

/** Narrow an untrusted key — a stored row, or a form field. */
export function parseSectionKey(value: string): LandingSectionKey | null {
  return (
    LANDING_SECTION_KEYS.find((key) => key === value) ?? null
  );
}

/**
 * The New Arrival band's media switch.
 *
 * `FEATURED` is the original behaviour — the featured product's own photograph —
 * and is what an unset row means. The other two are assets belonging to the
 * band rather than to any product; see
 * `supabase/sql/0044_new_arrival_presentation.sql` for why they live here and
 * not on `"Product"`.
 */
export type SectionMediaType = "FEATURED" | "IMAGE" | "FILM";

/**
 * What a band's `settings` may carry.
 *
 * One shape for every band rather than a union, because only New Arrival uses
 * it and a union of one is a worse thing to read. Both fields are optional and
 * the renderer treats a missing `mediaType` as `IMAGES`, which is what the
 * database's check constraint also assumes.
 */
export interface SectionSettings {
  /**
   * Hero row only: `false` is the admin's "Text only" — the stored images and
   * film are kept but not shown, so choosing Images again brings them back.
   * Missing means `true`.
   */
  showMedia?: boolean;

  mediaType?: SectionMediaType;
  /** Used when `mediaType` is `FILM`. */
  videoUrl?: string | null;
  /** Used when `mediaType` is `IMAGE` — a banner belonging to this band. */
  imageUrl?: string | null;
  imageAlt?: string | null;

  /*
   * The overrides.
   *
   * Each is a pair: a `show*` flag and an optional value. Hidden means the
   * element is not rendered at all; shown with an empty value means "use the
   * featured product's own", which is what the band did before any of this
   * existed. So a row with none of these set renders exactly what it always
   * rendered — the backward-compatible default is the absence of configuration.
   */
  /**
   * The small line above the title.
   *
   * Shown with an empty value means "use the house wording" — the dictionary's
   * `home.featured.eyebrow`, which is what this line was before it was
   * configurable. Unlike the title and the paragraph it has no product to fall
   * back to: an eyebrow names the *band*, not the bottle.
   */
  showEyebrow?: boolean;
  eyebrow?: string | null;
  showTitle?: boolean;
  title?: string | null;
  showDescription?: boolean;
  description?: string | null;
  showCta?: boolean;
  ctaLabel?: string | null;
  ctaHref?: string | null;
}

/**
 * The band's presentation, with every fallback already applied.
 *
 * Built in one place so the page does not carry nine `??` expressions inline,
 * and so "empty means fall back" is stated once rather than implied nine times.
 */
export interface NewArrivalPresentation {
  mediaType: SectionMediaType;
  videoUrl: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  showEyebrow: boolean;
  /** `null` means the dictionary's house wording — the band has no product
   * eyebrow to inherit. */
  eyebrow: string | null;
  showTitle: boolean;
  title: string | null;
  showDescription: boolean;
  description: string | null;
  showCta: boolean;
  ctaLabel: string | null;
  ctaHref: string | null;
}

/**
 * Resolve the band's settings against the featured product.
 *
 * `product` is what the band falls back to, and may be `null` — a band
 * configured entirely by hand needs no product, though one with no product and
 * no title has nothing to say and the page renders nothing.
 */
export function resolveNewArrival(
  settings: SectionSettings,
  product: { name: string; story: string | null; description: string; slug: string } | null,
): NewArrivalPresentation {
  const trimmed = (value: string | null | undefined) => {
    const text = value?.trim();
    return text ? text : null;
  };

  return {
    // An unset switch is FEATURED, which is what 0043's rows meant by IMAGES.
    mediaType: settings.mediaType ?? "FEATURED",
    videoUrl: trimmed(settings.videoUrl),
    imageUrl: trimmed(settings.imageUrl),
    imageAlt: trimmed(settings.imageAlt),

    showEyebrow: settings.showEyebrow ?? true,
    eyebrow: trimmed(settings.eyebrow),

    showTitle: settings.showTitle ?? true,
    title: trimmed(settings.title) ?? product?.name ?? null,

    showDescription: settings.showDescription ?? true,
    description:
      trimmed(settings.description) ??
      (product ? (product.story ?? product.description) : null),

    showCta: settings.showCta ?? true,
    ctaLabel: trimmed(settings.ctaLabel),
    ctaHref:
      trimmed(settings.ctaHref) ?? (product ? `/perfume/${product.slug}` : null),
  };
}

/** One band, resolved for rendering. */
export interface LandingSection {
  key: LandingSectionKey;
  isEnabled: boolean;
  sortOrder: number;
  isPinned: boolean;
  settings: SectionSettings;
  /**
   * The section's editable wording — `settings->'copy'`, parsed on its own so a
   * bad value drops only the wording, never the section's media settings.
   * Empty means "use the dictionary default"; see `resolveCopy()`.
   */
  copy: SectionCopy;
}

/**
 * The order the page renders, given whatever the database returned.
 *
 * Two rules, and both exist so a half-configured table cannot blank the page:
 * a key the registry does not know is dropped, and a registry key with no row
 * is appended as enabled. The pinned band is lifted to the front regardless of
 * its stored position, so no ordering can put the header's ground in doubt.
 */
export function resolveSectionOrder(
  rows: readonly LandingSection[],
): LandingSection[] {
  const byKey = new Map(rows.map((row) => [row.key, row]));

  const resolved = LANDING_SECTION_KEYS.map<LandingSection>((key) => {
    const stored = byKey.get(key);
    const meta = SECTION_REGISTRY[key];

    return (
      stored ?? {
        key,
        isEnabled: true,
        sortOrder: LANDING_SECTION_KEYS.indexOf(key),
        isPinned: meta.isPinned,
        settings: {},
        copy: {},
      }
    );
  });

  return resolved.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    // Ties fall back to the shipped order, so a save that assigned the same
    // number twice still renders deterministically.
    return (
      LANDING_SECTION_KEYS.indexOf(a.key) - LANDING_SECTION_KEYS.indexOf(b.key)
    );
  });
}

/* ── The two home page styles ─────────────────────────────── */

/**
 * Which home page design visitors see — `"BoutiqueSetting"."homeStyle"`.
 * CLASSIC is the page the site launched with; EDITORIAL is the airier split
 * layout (prompts/home-page-style-switch.md). Both render the same sections,
 * in the same order, from the same records.
 */
export const HOME_STYLES = ["CLASSIC", "EDITORIAL"] as const;

export type HomeStyle = (typeof HOME_STYLES)[number];

export const HOME_STYLE_LABELS: Record<HomeStyle, string> = {
  CLASSIC: "Classic",
  /*
   * Stored as `EDITORIAL` (the 0082 check constraint); shown as Gallery since
   * the full-screen photographic layout replaced the framed Editorial one.
   */
  EDITORIAL: "Gallery",
};

/** The preview route's segment for a style, and back. */
export function homeStyleSlug(style: HomeStyle): string {
  return style.toLowerCase();
}

export function parseHomeStyleSlug(value: string): HomeStyle | null {
  return HOME_STYLES.find((style) => homeStyleSlug(style) === value) ?? null;
}

/* ── Editable section wording ─────────────────────────────── */

/**
 * Every wording field a section can carry. Each text field has an `_ar` twin;
 * `imageUrl` is the one value shared by both languages.
 *
 * Which fields a given section offers is `SECTION_COPY_FIELDS` — the storage
 * shape is one flat object for all of them, so the parser and the action have
 * one schema to keep.
 */
export const COPY_TEXT_FIELDS = [
  "eyebrow",
  "heading",
  "intro",
  "body1",
  "body2",
  "ctaLabel",
  "imageAlt",
  "strip",
  "title",
  "description",
] as const;

export type CopyTextField = (typeof COPY_TEXT_FIELDS)[number];

export type SectionCopy = Partial<
  Record<CopyTextField | `${CopyTextField}_ar` | "imageUrl", string>
>;

/** The longest each field may be. Labels are short; prose is not. */
export const COPY_LIMITS: Record<CopyTextField, number> = {
  eyebrow: 60,
  heading: 140,
  intro: 600,
  body1: 900,
  body2: 900,
  ctaLabel: 60,
  imageAlt: 200,
  strip: 200,
  title: 120,
  description: 600,
};

/**
 * The text fields each section shows in the admin, in display order.
 *
 * New Arrival's English overrides keep living where they always have
 * (`settings.eyebrow`, `.title`, …, edited by its own form), so its copy
 * carries only the Arabic twins of them — listed here as their English names
 * and rendered by the New Arrival form, not by the generic copy fields.
 */
export const SECTION_COPY_FIELDS: Record<LandingSectionKey, readonly CopyTextField[]> = {
  hero: ["eyebrow", "strip"],
  collections: ["eyebrow", "heading", "intro"],
  essences: ["eyebrow", "heading"],
  story: ["eyebrow", "heading", "body1", "body2", "ctaLabel", "imageAlt"],
  craft: ["eyebrow", "heading", "intro"],
  featured: ["eyebrow", "title", "description", "ctaLabel"],
  ingredients: ["eyebrow", "heading"],
  journal: ["eyebrow", "heading"],
  testimonials: [],
  newsletter: ["eyebrow", "heading", "intro"],
};

/**
 * One wording field for the active language, or the default.
 *
 * Arabic reads only the `_ar` twin. An English value typed into the dashboard
 * is never shown on the Arabic page in its place — the Arabic dictionary
 * default is — because a heading in the wrong language is worse than the
 * house wording in the right one.
 */
export function resolveCopy(
  copy: SectionCopy,
  field: CopyTextField,
  locale: "en" | "ar",
  fallback: string,
): string {
  const value = locale === "ar" ? copy[`${field}_ar`] : copy[field];
  const text = value?.trim();
  return text ? text : fallback;
}

/** Like `resolveCopy()`, but `null` when nothing was typed. */
export function storedCopy(
  copy: SectionCopy,
  field: CopyTextField,
  locale: "en" | "ar",
): string | null {
  const value = locale === "ar" ? copy[`${field}_ar`] : copy[field];
  const text = value?.trim();
  return text ? text : null;
}
