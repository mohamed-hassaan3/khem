"use server";

/**
 * Admin → Content → Emails (prompts/email-banners-admin.md).
 *
 * Two actions, each with `requireAdmin()` as its first statement — a Server
 * Action is a public endpoint and does not inherit its page's protection:
 *
 *  - `updateEmailBanner` saves one letter's photograph, alt text and switch.
 *  - `sendTestLetter` sends that letter, built from sample data with what is
 *    saved, to the signed-in admin's own verified address. It takes no
 *    recipient: a test can never be aimed at anyone else.
 */

import { z } from "zod";

import { requireAdmin } from "@/src/lib/admin/auth";
import { houseFromAddress } from "@/src/lib/email/addresses";
import { EMAIL_BANNER_KEYS, type EmailBannerKey } from "@/src/lib/email/banners";
import { getEmailClient } from "@/src/lib/email/client";
import { stripHeaderBreaks } from "@/src/lib/email/escape";
import { isRateLimited } from "@/src/lib/email/rate-limit";
import { sampleLetterForBanner } from "@/src/lib/email/samples";
import { isLocale } from "@/src/lib/i18n/config";
import { getSocialProfiles } from "@/src/services/contact";
import { primeEmailBanners, saveEmailBanner } from "@/src/services/email-banners";

export type EmailBannerResult = { ok: true; message: string } | { ok: false; message: string; field?: string };

const CLOUD_PREFIX = /^https:\/\/res\.cloudinary\.com\/co1xzkhf\/image\/upload\//;

const keySchema = z.enum(EMAIL_BANNER_KEYS as [EmailBannerKey, ...EmailBannerKey[]]);

const saveSchema = z
  .object({
    key: keySchema,
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .regex(CLOUD_PREFIX, "Use an image uploaded here. Links to other sites can't go in a customer email."),
    alt: z.string().trim().max(160, "Keep the description under 160 characters."),
    alt_ar: z.string().trim().max(160, "Keep the description under 160 characters."),
    enabled: z.boolean(),
  })
  .superRefine((value, ctx) => {
    // Shown or not, a saved banner always carries both descriptions: the
    // switch can be turned back on without anyone remembering to add them.
    if (value.alt.length === 0) ctx.addIssue({ code: "custom", path: ["alt"], message: "Describe the photograph in English." });
    if (value.alt_ar.length === 0) ctx.addIssue({ code: "custom", path: ["alt_ar"], message: "Describe the photograph in Arabic." });
  });

export async function updateEmailBanner(input: unknown): Promise<EmailBannerResult> {
  const actor = await requireAdmin();

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      message: issue?.message ?? "That could not be saved. Check the fields and try again.",
      field: typeof issue?.path[0] === "string" ? issue.path[0] : undefined,
    };
  }

  const { key, ...setting } = parsed.data;
  const saved = await saveEmailBanner(key, setting, actor.email);

  return saved
    ? { ok: true, message: "Saved. The next letter uses it." }
    : { ok: false, message: "That could not be saved. Please try again in a moment." };
}

/** Ten tests per admin per ten minutes: enough to compare, not enough to flood an inbox. */
const TEST_LIMIT = { limit: 10, windowMs: 10 * 60 * 1_000 };

export async function sendTestLetter(input: unknown): Promise<EmailBannerResult> {
  const actor = await requireAdmin();

  const parsed = z.object({ key: keySchema, locale: z.string() }).safeParse(input);
  if (!parsed.success || !isLocale(parsed.data.locale)) {
    return { ok: false, message: "That letter could not be found." };
  }

  if (isRateLimited("email-banner-test", actor.email, TEST_LIMIT)) {
    return { ok: false, message: "That is ten tests in ten minutes. Try again shortly." };
  }

  const resend = getEmailClient();
  if (!resend) return { ok: false, message: "Email is not configured on this server." };

  await primeEmailBanners();
  // The seal is linked from the site rather than attached: the footer's own
  // fallback, and the same thing a campaign test does.
  const socials = await getSocialProfiles();
  const payload = sampleLetterForBanner(parsed.data.key, parsed.data.locale, socials);

  try {
    const { error } = await resend.emails.send({
      from: houseFromAddress(),
      to: actor.email,
      subject: stripHeaderBreaks(`[Test] ${payload.subject}`),
      html: payload.html,
      text: payload.text,
    });

    if (error) return { ok: false, message: "The test could not be sent. Please try again." };
    return { ok: true, message: `Test sent to ${actor.email}.` };
  } catch {
    return { ok: false, message: "The test could not be sent. Please try again." };
  }
}
