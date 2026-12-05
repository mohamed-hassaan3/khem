/**
 * The perfume page's story data — film, bottle cut-out, three materials — and
 * the house's natural-oils block (prompts/pdp-materials-story.md, migration
 * `0086_product_story_media.sql`).
 *
 * Two halves: what the dashboard may submit (admin input), and what the
 * storefront accepts from the database (row parsing). Both live here so the
 * vocabulary — the three stages, the URL rules — is written once.
 */
import { z } from "zod";

import { ALLOWED_IMAGE_HOSTS } from "@/src/schemas/admin";
import { isCloudinaryVideo } from "@/src/lib/video-url";

export const MATERIAL_TIERS = ["TOP", "HEART", "BASE"] as const;
export type MaterialTier = (typeof MATERIAL_TIERS)[number];

// ── shared field rules ─────────────────────────────────────────

const blankToNull = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((value) => (value.length === 0 ? null : value))
    .nullable()
    .default(null);

function isAllowedImage(value: string): boolean {
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "https:" && (ALLOWED_IMAGE_HOSTS as readonly string[]).includes(hostname);
  } catch {
    return false;
  }
}

/** A hosted image, or a photograph shipped with the site (`/home/gallery/…`). */
function isImageOrSitePath(value: string): boolean {
  return /^\/[a-z0-9/_.-]+\.(jpe?g|png|webp|avif)$/i.test(value) || isAllowedImage(value);
}

const optionalImage = blankToNull(2_000).refine(
  (value) => value === null || isAllowedImage(value),
  `Images must be https and hosted on: ${ALLOWED_IMAGE_HOSTS.join(", ")}.`,
);

const optionalStepImage = blankToNull(2_000).refine(
  (value) => value === null || isImageOrSitePath(value),
  "Use a hosted https image or a site path such as /home/gallery/craft.jpg.",
);

const optionalFilm = blankToNull(2_000).refine(
  (value) => value === null || isCloudinaryVideo(value),
  "Films must be a Cloudinary video link (…/video/upload/…).",
);

// ── admin input ────────────────────────────────────────────────

export const saveProductStorySchema = z.object({
  slug: z.string().trim().min(1).max(120),
  filmUrl: optionalFilm,
  bottleCutoutUrl: optionalImage,
  bottleCutoutAlt: blankToNull(200),
  bottleCutoutAlt_ar: blankToNull(200),
  materials: z
    .array(
      z.object({
        tier: z.enum(MATERIAL_TIERS),
        /** Blank means "no material for this stage". */
        ingredientId: blankToNull(120),
        line: blankToNull(280),
        line_ar: blankToNull(280),
      }),
    )
    .length(3)
    .refine(
      (rows) => new Set(rows.map((row) => row.tier)).size === 3,
      "Each stage appears once.",
    ),
});
export type SaveProductStoryInput = z.input<typeof saveProductStorySchema>;

const pillarSchema = z.object({
  title: z.string().trim().min(1, "A pillar needs a title.").max(40),
  title_ar: blankToNull(40),
  text: z.string().trim().min(1, "A pillar needs a line.").max(80),
  text_ar: blankToNull(80),
});

export const saveOilsStorySchema = z.object({
  eyebrow: z.string().trim().min(1, "Required.").max(80),
  eyebrow_ar: blankToNull(80),
  title: z.string().trim().min(1, "Required.").max(120),
  title_ar: blankToNull(120),
  body: z.string().trim().min(1, "Required.").max(600),
  body_ar: blankToNull(600),
  pillars: z.array(pillarSchema).length(3),
  steps: z
    .array(
      z.object({
        id: z
          .string()
          .trim()
          .regex(/^[a-z0-9-]{1,60}$/, "Step ids are lowercase letters, digits and hyphens."),
        title: z.string().trim().min(1, "A step needs a title.").max(80),
        title_ar: blankToNull(80),
        body: z.string().trim().min(1, "A step needs a line.").max(300),
        body_ar: blankToNull(300),
        imageUrl: optionalStepImage,
        imageAlt: blankToNull(200),
        imageAlt_ar: blankToNull(200),
      }),
    )
    .min(1)
    .max(6),
});
export type SaveOilsStoryInput = z.input<typeof saveOilsStorySchema>;

// ── database rows (storefront + dashboard reads) ───────────────

export const productMediaRowSchema = z.object({
  filmUrl: z.string().nullable().default(null),
  bottleCutoutUrl: z.string().nullable().default(null),
  bottleCutoutAlt: z.string().nullable().default(null),
  bottleCutoutAlt_ar: z.string().nullable().default(null),
});

const ingredientJoinSchema = z.object({
  id: z.string(),
  name: z.string(),
  name_ar: z.string().nullable().default(null),
  latinName: z.string().nullable().default(null),
  origin: z.string().nullable().default(null),
  origin_ar: z.string().nullable().default(null),
  imageUrl: z.string().nullable().default(null),
  imageAlt: z.string().nullable().default(null),
  imageAlt_ar: z.string().nullable().default(null),
});

export const productMaterialRowSchema = z.object({
  tier: z.enum(MATERIAL_TIERS),
  line: z.string().nullable().default(null),
  line_ar: z.string().nullable().default(null),
  ingredient: z.union([ingredientJoinSchema, z.array(ingredientJoinSchema)]).nullable(),
});

export const PRODUCT_MATERIAL_COLUMNS =
  "tier, line, line_ar, ingredient:Ingredient(id, name, name_ar, latinName, origin, origin_ar, imageUrl, imageAlt, imageAlt_ar)";

export const oilsStoryRowSchema = z.object({
  eyebrow: z.string(),
  eyebrow_ar: z.string().nullable().default(null),
  title: z.string(),
  title_ar: z.string().nullable().default(null),
  body: z.string(),
  body_ar: z.string().nullable().default(null),
  pillars: z.array(
    z.object({
      title: z.string(),
      title_ar: z.string().nullable().optional(),
      text: z.string(),
      text_ar: z.string().nullable().optional(),
    }),
  ),
});

export const oilsStepRowSchema = z.object({
  id: z.string(),
  sortOrder: z.number(),
  title: z.string(),
  title_ar: z.string().nullable().default(null),
  body: z.string(),
  body_ar: z.string().nullable().default(null),
  imageUrl: z.string().nullable().default(null),
  imageAlt: z.string().nullable().default(null),
  imageAlt_ar: z.string().nullable().default(null),
});
