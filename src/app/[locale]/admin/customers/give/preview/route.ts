import { getAdminActor } from "@/src/lib/admin/auth";
import { privateCodeEmail } from "@/src/lib/email/private-code-mail";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import { getSocialProfiles } from "@/src/services/contact";
import { primeEmailBanners } from "@/src/services/email-banners";

/**
 * The Give a code letter, exactly as a customer would receive it — for the
 * "Preview letter" links on the form (Stage 4,
 * prompts/admin-people-and-benefits.md).
 *
 * Admin only: anybody else gets the same 404 as an unknown URL. Read only;
 * nothing is sent. The logo is the public file rather than the inline
 * attachment a real letter carries, because a browser cannot resolve `cid:`.
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const actor = await getAdminActor();
  if (!actor) return new Response("Not found", { status: 404 });

  const url = new URL(request.url);
  const code = (url.searchParams.get("code") ?? "").trim().toUpperCase().slice(0, 40);
  const note = (url.searchParams.get("note") ?? "").slice(0, 400);
  const locale = url.searchParams.get("locale") === "ar" ? "ar" : "en";

  const supabase = getSupabaseAdmin();
  const { data: discount } = supabase && /^[A-Z0-9-]{3,40}$/.test(code)
    ? await supabase
        .from("discounts")
        .select("kind, value, minimumOrderInCents, appliesTo, endsAt")
        .eq("code", code)
        .maybeSingle()
    : { data: null };

  if (!discount) return new Response("That code could not be found.", { status: 404 });

  // The house's chosen photograph (Admin → Content → Emails).
  await primeEmailBanners();
  const payload = privateCodeEmail({
    locale,
    firstName: locale === "ar" ? "ليلى" : "Layla",
    code,
    terms: {
      kind: discount.kind === "FIXED" ? "FIXED" : "PERCENTAGE",
      value: Number(discount.value),
      minimumOrderInCents: Number(discount.minimumOrderInCents ?? 0),
      appliesToAll: discount.appliesTo === "ALL",
    },
    expiresAt: typeof discount.endsAt === "string" ? discount.endsAt : null,
    note: note.trim() || null,
    socials: await getSocialProfiles(),
    logoSrc: "/email/khem-logo.png",
  });

  return new Response(payload.html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
