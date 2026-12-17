import "server-only";

import { z } from "zod";

import {
  defaultEmailBanner,
  EMAIL_BANNER_KEYS,
  type EmailBannerKey,
  type EmailBannerSetting,
  setEmailBannerSettings,
} from "@/src/lib/email/banners";
import { getSupabaseAdmin } from "@/src/lib/supabase";

/**
 * The house's choice of photograph for each letter (`"EmailBanner"`, 0118;
 * prompts/email-banners-admin.md).
 *
 * Read by every sender of a letter that carries a banner, once, just before the
 * letter is built. Cached for a minute so a burst of order letters costs one
 * read; a save in the admin clears the cache, and the site runs as one process
 * (`deploy/ecosystem.config.cjs`), so the next letter uses the new photograph.
 */

const TTL_MS = 60_000;
let loadedAt = 0;

const rowSchema = z.object({
  key: z.enum(EMAIL_BANNER_KEYS as [EmailBannerKey, ...EmailBannerKey[]]),
  imageUrl: z.string(),
  alt: z.string(),
  alt_ar: z.string(),
  enabled: z.boolean(),
  updatedAt: z.string().nullable().catch(null),
  updatedBy: z.string().nullable().catch(null),
});

export type EmailBannerRow = z.infer<typeof rowSchema>;

async function readRows(): Promise<EmailBannerRow[] | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("EmailBanner")
    .select('key, "imageUrl", alt, alt_ar, enabled, "updatedAt", "updatedBy"');

  if (error) {
    console.error(`[email-banners] read failed: ${error.message}`);
    return null;
  }

  return (Array.isArray(data) ? data : []).flatMap((row) => {
    const parsed = rowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Load the saved banners into the letter builders. Never throws: on any
 * failure the builders keep using the defaults in code.
 */
export async function primeEmailBanners(): Promise<void> {
  if (Date.now() - loadedAt < TTL_MS) return;
  try {
    const rows = await readRows();
    if (!rows) return;
    setEmailBannerSettings(
      new Map(
        rows.map((row): [EmailBannerKey, EmailBannerSetting] => [
          row.key,
          { imageUrl: row.imageUrl, alt: row.alt, alt_ar: row.alt_ar, enabled: row.enabled },
        ]),
      ),
    );
    loadedAt = Date.now();
  } catch (cause) {
    console.error(
      "[email-banners] prime threw:",
      cause instanceof Error ? cause.message : "unknown error",
    );
  }
}

/** Forget the cache, so the next letter reads what was just saved. */
export function clearEmailBannerCache(): void {
  loadedAt = 0;
}

/** Every key, saved or default, for the admin page. */
export async function listEmailBanners(): Promise<
  { key: EmailBannerKey; setting: EmailBannerSetting; updatedAt: string | null; updatedBy: string | null; saved: boolean }[]
> {
  const rows = (await readRows()) ?? [];
  const byKey = new Map(rows.map((row) => [row.key, row]));

  return EMAIL_BANNER_KEYS.map((key) => {
    const row = byKey.get(key);
    return row
      ? {
          key,
          setting: { imageUrl: row.imageUrl, alt: row.alt, alt_ar: row.alt_ar, enabled: row.enabled },
          updatedAt: row.updatedAt,
          updatedBy: row.updatedBy,
          saved: true,
        }
      : { key, setting: defaultEmailBanner(key), updatedAt: null, updatedBy: null, saved: false };
  });
}

/** Write one banner. The caller has already checked the admin and the input. */
export async function saveEmailBanner(
  key: EmailBannerKey,
  setting: EmailBannerSetting,
  actorEmail: string,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { error } = await supabase.from("EmailBanner").upsert({
    key,
    imageUrl: setting.imageUrl,
    alt: setting.alt,
    alt_ar: setting.alt_ar,
    enabled: setting.enabled,
    updatedAt: new Date().toISOString(),
    updatedBy: actorEmail,
  });

  if (error) {
    console.error(`[email-banners] save failed for ${key}: ${error.message}`);
    return false;
  }

  clearEmailBannerCache();
  return true;
}
