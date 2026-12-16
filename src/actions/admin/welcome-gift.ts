"use server";

/**
 * The Welcome gift, saved from one page.
 *
 * (prompts/admin-people-and-benefits.md, Stage 5.) Before this, the same gift
 * was set in three places: Loyalty → Points ("what signing up is worth"), a
 * checkbox on the discount form ("use as the welcome offer"), and the
 * Announcement bar page (the popup's words and photograph). Those three now
 * point here and no longer write these values, so two screens can never
 * overwrite each other.
 *
 * Three rows in three tables, written in order: the code, then the gift, then
 * the popup. Each is independent and safe on its own; if one fails, the message
 * says which parts were saved. Nothing here changes what a code is worth or
 * who may redeem it — `"isWelcome"` only decides which private code a new
 * person is given (`0030_welcome.sql`; the trigger there releases the previous
 * holder in the same statement).
 *
 * `requireAdmin()` first, Zod before any query, as every action here.
 */

import { requireAdmin } from "@/src/lib/admin/auth";
import { revalidateMarketing } from "@/src/lib/admin/revalidate";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { AdminActionResult } from "@/src/schemas/admin";
import { welcomeGiftSchema } from "@/src/schemas/marketing";

import { UNCONFIGURED, fieldErrorsFrom } from "./shared";

export async function saveWelcomeGift(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = welcomeGiftSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const fields = parsed.data;
  const saved: string[] = [];

  // 1. The code — only when the gift is a code, and only a live private one.
  if (fields.signupBenefit === "WELCOME_DISCOUNT") {
    const { data: discount } = await supabase
      .from("discounts")
      .select("code, requiresGrant, isActive, isWelcome")
      .eq("code", fields.welcomeCode)
      .maybeSingle();

    if (!discount) {
      return { ok: false, message: "Some fields need attention.", fieldErrors: { welcomeCode: "That code no longer exists." } };
    }
    if (!discount.requiresGrant) {
      return {
        ok: false,
        message: "Some fields need attention.",
        fieldErrors: { welcomeCode: "The welcome gift must be a private code, or anyone could type it. Make it private under Codes first." },
      };
    }
    if (!discount.isActive) {
      return {
        ok: false,
        message: "Some fields need attention.",
        fieldErrors: { welcomeCode: "That code is switched off. Switch it on under Codes first." },
      };
    }

    if (!discount.isWelcome) {
      const { error } = await supabase
        .from("discounts")
        .update({ isWelcome: true, updatedAt: new Date().toISOString() })
        .eq("code", fields.welcomeCode);
      if (error) {
        console.error(`[admin] saveWelcomeGift code rejected (${actor.email}): ${error.message}`);
        return { ok: false, message: "The welcome code could not be changed. Nothing was saved." };
      }
    }
    saved.push("code");
  }

  // 2. What signing up is worth.
  {
    const { error } = await supabase
      .from("BenefitSetting")
      .update({ signupBenefit: fields.signupBenefit, signupPoints: fields.signupPoints, updatedAt: new Date().toISOString() })
      .eq("id", "default");
    if (error) {
      console.error(`[admin] saveWelcomeGift gift rejected (${actor.email}): ${error.message}`);
      return { ok: false, message: `The gift could not be saved${saved.length ? " (the code was)" : ""}. Try again.` };
    }
    saved.push("gift");
  }

  // 3. The popup.
  {
    const { error } = await supabase
      .from("MarketingSetting")
      .update({
        offerPopupEnabled: fields.offerPopupEnabled,
        offerPopupDelayMs: fields.offerPopupDelayMs,
        offerPopupScrollPercent: fields.offerPopupScrollPercent,
        offerPopupSnoozeDays: fields.offerPopupSnoozeDays,
        offerPopupEyebrow: fields.offerPopupEyebrow,
        offerPopupEyebrow_ar: fields.offerPopupEyebrowAr,
        offerPopupHeading: fields.offerPopupHeading,
        offerPopupHeading_ar: fields.offerPopupHeadingAr,
        offerPopupBody: fields.offerPopupBody,
        offerPopupBody_ar: fields.offerPopupBodyAr,
        offerPopupImageUrl: fields.offerPopupImageUrl,
        offerPopupImageAlt: fields.offerPopupImageAlt,
        offerPopupImageAlt_ar: fields.offerPopupImageAltAr,
        updatedAt: new Date().toISOString(),
      })
      .eq("id", "default");
    if (error) {
      console.error(`[admin] saveWelcomeGift popup rejected (${actor.email}): ${error.message}`);
      revalidateMarketing();
      return { ok: false, message: "The gift was saved, but the popup could not be. Try saving again." };
    }
  }

  revalidateMarketing();
  console.info(`[admin] welcome gift saved by ${actor.email}: ${fields.signupBenefit}${fields.signupBenefit === "WELCOME_DISCOUNT" ? ` ${fields.welcomeCode}` : ""}`);
  return { ok: true, slug: "default", message: "Welcome gift saved. The popup and the welcome letter now promise it." };
}
