/**
 * House-wide settings — the single `"BoutiqueSetting"` row.
 *
 * Three addresses the whole site quotes, plus which fragrance is featured on
 * the home page. They live together because they are one row: reading them
 * separately would be three round trips for three columns.
 *
 * ## The fallback
 *
 * When the row cannot be read, the addresses fall back to {@link HOUSE_EMAIL}.
 * That is not decoration. `inboxAddress()` sends the contact form somewhere, and
 * "somewhere" must never be undefined or an empty string — a swallowed enquiry
 * is worse than a database outage, because nobody finds out. The featured
 * product has no such fallback: an absent feature section is a fine degradation.
 */

import "server-only";

import { HOUSE_EMAIL } from "@/src/constants/contact";
import { getSupabaseAdmin, getSupabasePublic } from "@/src/lib/supabase";
import {
  BOUTIQUE_SETTING_COLUMNS,
  toBoutiqueSetting,
  type BoutiqueSetting,
} from "@/src/schemas/db/directory";
import { DEFAULT_GIFT_SETTINGS, type GiftSettings } from "@/src/lib/gift";
import { HOME_STYLES, type HomeStyle } from "@/src/lib/landing-sections";

const FALLBACK: BoutiqueSetting = {
  houseEmail: HOUSE_EMAIL,
  conciergeEmail: HOUSE_EMAIL,
  wholesaleEmail: HOUSE_EMAIL,
  featuredProductSlug: null,
};

export async function getBoutiqueSettings(): Promise<BoutiqueSetting> {
  const supabase = getSupabasePublic();
  if (!supabase) return FALLBACK;

  const { data, error } = await supabase
    .from("BoutiqueSetting")
    .select(BOUTIQUE_SETTING_COLUMNS)
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    console.error(`[settings] getBoutiqueSettings failed: ${error.message}`);
    return FALLBACK;
  }

  return toBoutiqueSetting(data) ?? FALLBACK;
}

/**
 * Which home page design visitors see.
 *
 * Its own one-column select, deliberately not part of
 * `BOUTIQUE_SETTING_COLUMNS`: if `0082_home_style_and_section_copy.sql` has not
 * been applied the column does not exist, and folding it into the shared
 * select would take contact, stockists and the featured product down with it.
 * Here a missing column, an unreachable database or an unknown value all mean
 * CLASSIC — the page the site has always shown.
 */
export async function getHomeStyle(): Promise<HomeStyle> {
  const supabase = getSupabasePublic();
  if (!supabase) return "CLASSIC";

  const { data, error } = await supabase
    .from("BoutiqueSetting")
    .select("homeStyle")
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    console.error(`[settings] getHomeStyle failed: ${error.message}`);
    return "CLASSIC";
  }

  const value = (data as { homeStyle?: unknown } | null)?.homeStyle;
  return HOME_STYLES.find((style) => style === value) ?? "CLASSIC";
}

/**
 * The gifting switches (Admin → Settings → Gifting, 0104).
 *
 * Its own select for the same reason as `getHomeStyle()`: a deployment ahead
 * of the migration, or an unreachable database, must not take the rest of the
 * settings down. Any failure means both on — what the site offered before the
 * switches existed — and `place_order()` reads the columns itself regardless.
 */
export async function getGiftSettings(): Promise<GiftSettings> {
  const supabase = getSupabasePublic();
  if (!supabase) return DEFAULT_GIFT_SETTINGS;

  const { data, error } = await supabase
    .from("BoutiqueSetting")
    .select("giftCardsEnabled, giftWrapEnabled")
    .eq("id", "default")
    .maybeSingle();

  if (error || !data) {
    if (error) console.error(`[settings] getGiftSettings failed: ${error.message}`);
    return DEFAULT_GIFT_SETTINGS;
  }

  return {
    cards: data.giftCardsEnabled !== false,
    wrap: data.giftWrapEnabled !== false,
  };
}

/**
 * Desk test mode (0110, prompts/admin-test-mode.md). Read with the server key,
 * never the public one: whether the house is testing is nobody else's business.
 * Off when it cannot be read — the safe direction, since off means every order
 * is a real one.
 */
export async function getTestMode(): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const { data, error } = await supabase.from("BoutiqueSetting").select("testMode").eq("id", "default").maybeSingle();
  if (error) {
    // Before 0110 is applied the column does not exist; that is "off".
    console.error(`[settings] getTestMode failed: ${error.message}`);
    return false;
  }
  return data?.testMode === true;
}
