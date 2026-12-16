"use client";

/**
 * The Welcome gift — what a new subscriber or account receives, and the popup
 * that promises it — on one form with one save.
 *
 * (prompts/admin-people-and-benefits.md, Stage 5, mockup E.) Replaces three
 * controls that lived apart: "What signing up is worth" (Points), "Use as the
 * welcome offer" (a discount), and the popup's words and photograph
 * (Announcement bar). `saveWelcomeGift` writes them in one action.
 *
 * The preview on the right is approximate: it shows the words, the photograph
 * and the promise together so a mismatch is visible before saving. The real
 * popup is `src/components/marketing/OfferPopup.tsx`.
 */

import { useState, useTransition } from "react";

import { saveWelcomeGift } from "@/src/actions/admin/welcome-gift";
import {
  AdminButton,
  AdminInput,
  AdminResultNotice,
  AdminSelect,
  AdminTextarea,
  AdminToggle,
} from "@/src/components/admin/fields";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminMarketingSettings } from "@/src/types/marketing";

export interface WelcomeCodeOption {
  code: string;
  /** "20% off" / "EGP 200 off". */
  worth: string;
}

const DELAY_OPTIONS = [
  { value: "10000", label: "10 seconds" },
  { value: "15000", label: "15 seconds" },
  { value: "20000", label: "20 seconds" },
  { value: "30000", label: "30 seconds" },
  { value: "60000", label: "1 minute" },
] as const;

const GIFTS = [
  { value: "WELCOME_DISCOUNT", title: "A private discount code", text: "Each new person is given the code below, once, and told about it in their letter." },
  { value: "REWARD_POINTS", title: "Points on their new account", text: "Credited when an account is opened. Needs Points switched on." },
  { value: "NONE", title: "Nothing", text: "The popup still invites people to the newsletter, but promises no gift." },
] as const;

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-lg border border-ground-border bg-stone/50 p-4 sm:p-6">
      <h2 className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-muted">
        <span className="me-2 text-ground-accent">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function WelcomeGiftForm({
  settings,
  signupBenefit: initialBenefit,
  signupPoints: initialPoints,
  rewardsEnabled,
  codes,
  welcomeCode: initialCode,
}: {
  settings: AdminMarketingSettings;
  signupBenefit: "WELCOME_DISCOUNT" | "REWARD_POINTS" | "NONE";
  signupPoints: number;
  rewardsEnabled: boolean;
  /** Live private codes — the only kind a welcome gift may be. */
  codes: readonly WelcomeCodeOption[];
  welcomeCode: string;
}) {
  const { toast } = useAdminToast();
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const [signupBenefit, setSignupBenefit] = useState<string>(initialBenefit);
  const [signupPoints, setSignupPoints] = useState(String(initialPoints));
  const [welcomeCode, setWelcomeCode] = useState(initialCode || codes[0]?.code || "");

  const [offerPopupEnabled, setOfferPopupEnabled] = useState(settings.offerPopupEnabled);
  const [offerPopupDelayMs, setOfferPopupDelayMs] = useState(String(settings.offerPopupDelayMs));
  const [offerPopupScrollPercent, setOfferPopupScrollPercent] = useState(String(settings.offerPopupScrollPercent));
  const [offerPopupSnoozeDays, setOfferPopupSnoozeDays] = useState(String(settings.offerPopupSnoozeDays));
  const [offerPopupEyebrow, setOfferPopupEyebrow] = useState(settings.offerPopupEyebrow ?? "");
  const [offerPopupEyebrowAr, setOfferPopupEyebrowAr] = useState(settings.offerPopupEyebrowAr ?? "");
  const [offerPopupHeading, setOfferPopupHeading] = useState(settings.offerPopupHeading);
  const [offerPopupHeadingAr, setOfferPopupHeadingAr] = useState(settings.offerPopupHeadingAr ?? "");
  const [offerPopupBody, setOfferPopupBody] = useState(settings.offerPopupBody ?? "");
  const [offerPopupBodyAr, setOfferPopupBodyAr] = useState(settings.offerPopupBodyAr ?? "");
  const [offerPopupImageUrl, setOfferPopupImageUrl] = useState(settings.offerPopupImageUrl);
  const [offerPopupImageAlt, setOfferPopupImageAlt] = useState(settings.offerPopupImageAlt);
  const [offerPopupImageAltAr, setOfferPopupImageAltAr] = useState(settings.offerPopupImageAltAr ?? "");
  const [previewLocale, setPreviewLocale] = useState<"en" | "ar">("en");

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const payload = {
    signupBenefit,
    signupPoints,
    welcomeCode,
    offerPopupEnabled,
    offerPopupDelayMs,
    offerPopupScrollPercent,
    offerPopupSnoozeDays,
    offerPopupEyebrow,
    offerPopupEyebrowAr,
    offerPopupHeading,
    offerPopupHeadingAr,
    offerPopupBody,
    offerPopupBodyAr,
    offerPopupImageUrl,
    offerPopupImageAlt,
    offerPopupImageAltAr,
  };

  const { markSaved } = useUnsavedGuard({ payload, save: () => persist(), pending: isPending });

  async function persist(): Promise<boolean> {
    setResult(null);
    const outcome = await saveWelcomeGift(payload);
    if (outcome.ok) {
      toast(outcome.message);
      markSaved();
    }
    setResult(outcome.ok ? null : outcome);
    return outcome.ok;
  }

  const chosen = codes.find((item) => item.code === welcomeCode);
  const promise =
    signupBenefit === "WELCOME_DISCOUNT"
      ? chosen
        ? previewLocale === "ar"
          ? `خصم ${chosen.worth.replace("off", "").trim()} على طلبك الأول`
          : `${chosen.worth} your first order`
        : "—"
      : signupBenefit === "REWARD_POINTS"
        ? previewLocale === "ar"
          ? `${signupPoints || 0} نقطة على حسابك الجديد`
          : `${signupPoints || 0} points on your new account`
        : previewLocale === "ar"
          ? "انضم إلى قائمتنا البريدية"
          : "Join the newsletter";

  const eyebrow = previewLocale === "ar" ? offerPopupEyebrowAr || offerPopupEyebrow : offerPopupEyebrow;
  const heading = previewLocale === "ar" ? offerPopupHeadingAr || offerPopupHeading : offerPopupHeading;
  const body = previewLocale === "ar" ? offerPopupBodyAr || offerPopupBody : offerPopupBody;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await persist();
        });
      }}
      className="grid gap-6 xl:grid-cols-[1fr_320px]"
    >
      <div className="min-w-0 space-y-5">
        <AdminResultNotice result={result} />

        <Step n={1} title="What new people get">
          <div className="space-y-2">
            {GIFTS.map((gift) => (
              <label
                key={gift.value}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors duration-300 ${
                  signupBenefit === gift.value ? "border-gold/60 bg-gold/5" : "border-ground-border bg-ground-bg/40"
                }`}
              >
                <input
                  type="radio"
                  name="signupBenefit"
                  checked={signupBenefit === gift.value}
                  onChange={() => setSignupBenefit(gift.value)}
                  className="mt-1 accent-[var(--color-gold)]"
                />
                <span>
                  <span className="block text-[13px] text-ground">{gift.title}</span>
                  <span className="block text-[12px] text-ground-muted">{gift.text}</span>
                </span>
              </label>
            ))}
          </div>

          {signupBenefit === "WELCOME_DISCOUNT" ? (
            codes.length === 0 ? (
              <p className="rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-[13px] text-ground">
                There is no live private code to give. Create one under Benefits → Codes, switch on
                &ldquo;Private code&rdquo;, then come back.
              </p>
            ) : (
              <AdminSelect
                id="welcomeCode"
                label="The code"
                value={welcomeCode}
                onChange={setWelcomeCode}
                options={codes.map((item) => ({ value: item.code, label: `${item.code} · ${item.worth}` }))}
                error={fieldErrors.welcomeCode}
                hint="Only private codes are listed, so the gift cannot be used by anyone it was not given to. What it is worth is edited on the code itself."
              />
            )
          ) : null}

          {signupBenefit === "REWARD_POINTS" ? (
            <>
              <AdminInput
                id="signupPoints"
                label="Points on a new account"
                type="number"
                value={signupPoints}
                onChange={setSignupPoints}
                error={fieldErrors.signupPoints}
                hint="Awarded once, the first time an account is opened."
              />
              {!rewardsEnabled ? (
                <p className="rounded-lg border border-danger/40 bg-danger/5 px-4 py-3 text-[13px] text-ground">
                  Points are switched off under Benefits → Loyalty, so the popup would promise {signupPoints || 0} points
                  and nothing would be awarded. Switch Points on first, or choose another gift.
                </p>
              ) : null}
            </>
          ) : null}
        </Step>

        <Step n={2} title="The welcome popup">
          <AdminToggle
            id="offerPopupEnabled"
            label="Show the popup"
            description="Shown once to a visitor who has not joined, after the delay or the reading depth below. Dismissing it hides it for the days below."
            checked={offerPopupEnabled}
            onChange={setOfferPopupEnabled}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <AdminSelect
              id="offerPopupDelayMs"
              label="Appears after"
              value={offerPopupDelayMs}
              onChange={setOfferPopupDelayMs}
              options={[...DELAY_OPTIONS]}
              error={fieldErrors.offerPopupDelayMs}
            />
            <AdminInput
              id="offerPopupScrollPercent"
              label="Or after reading, %"
              type="number"
              value={offerPopupScrollPercent}
              onChange={setOfferPopupScrollPercent}
              error={fieldErrors.offerPopupScrollPercent}
              hint="0 turns this off."
            />
            <AdminInput
              id="offerPopupSnoozeDays"
              label="Dismissal lasts, days"
              type="number"
              value={offerPopupSnoozeDays}
              onChange={setOfferPopupSnoozeDays}
              error={fieldErrors.offerPopupSnoozeDays}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminInput id="offerPopupEyebrow" label="Small line above — English" value={offerPopupEyebrow} onChange={setOfferPopupEyebrow} error={fieldErrors.offerPopupEyebrow} />
            <AdminInput id="offerPopupEyebrowAr" label="Small line above — Arabic" value={offerPopupEyebrowAr} onChange={setOfferPopupEyebrowAr} error={fieldErrors.offerPopupEyebrowAr} />
            <AdminInput id="offerPopupHeading" label="Heading — English" value={offerPopupHeading} onChange={setOfferPopupHeading} error={fieldErrors.offerPopupHeading} required />
            <AdminInput id="offerPopupHeadingAr" label="Heading — Arabic" value={offerPopupHeadingAr} onChange={setOfferPopupHeadingAr} error={fieldErrors.offerPopupHeadingAr} />
            <AdminTextarea id="offerPopupBody" label="Paragraph — English" value={offerPopupBody} onChange={setOfferPopupBody} error={fieldErrors.offerPopupBody} rows={3} />
            <AdminTextarea id="offerPopupBodyAr" label="Paragraph — Arabic" value={offerPopupBodyAr} onChange={setOfferPopupBodyAr} error={fieldErrors.offerPopupBodyAr} rows={3} />
          </div>
          <AdminInput
            id="offerPopupImageUrl"
            type="url"
            label="Photograph"
            value={offerPopupImageUrl}
            onChange={setOfferPopupImageUrl}
            error={fieldErrors.offerPopupImageUrl}
            required
            hint="Fills the whole card with the words over it. Portrait 2:3, the bottle in the middle third. Prompts: src/docs/offer-popup-image-prompts.md §4B."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminInput id="offerPopupImageAlt" label="Photograph description — English" value={offerPopupImageAlt} onChange={setOfferPopupImageAlt} error={fieldErrors.offerPopupImageAlt} required hint="For somebody who cannot see it." />
            <AdminInput id="offerPopupImageAltAr" label="Photograph description — Arabic" value={offerPopupImageAltAr} onChange={setOfferPopupImageAltAr} error={fieldErrors.offerPopupImageAltAr} />
          </div>
        </Step>

        <Step n={3} title="Where the gift goes out">
          <ul className="space-y-1.5 text-[13px] leading-relaxed text-ground-muted">
            <li>· <span className="text-ground">Popup and home-page form</span> — the visitor joins the newsletter and is given the gift.</li>
            <li>· <span className="text-ground">New account</span> — the welcome letter names the gift; a code also waits in their account.</li>
            <li>· Gifts already given stay valid when you change this.</li>
          </ul>
        </Step>

        <AdminButton type="submit" disabled={isPending}>
          {isPending ? "Saving" : "Save welcome gift"}
        </AdminButton>
      </div>

      {/* ── Live preview ── */}
      <aside className="space-y-3 xl:sticky xl:top-24 xl:self-start">
        <div className="flex items-center justify-between">
          <p className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">Popup preview</p>
          <div className="flex gap-1 text-[12px]">
            {(["en", "ar"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setPreviewLocale(value)}
                className={`h-7 cursor-pointer rounded-md px-2.5 ${previewLocale === value ? "bg-ground text-ground-bg" : "bg-transparent text-ground-muted"}`}
              >
                {value === "en" ? "English" : "Arabic"}
              </button>
            ))}
          </div>
        </div>
        <div
          dir={previewLocale === "ar" ? "rtl" : "ltr"}
          className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#0d0d0d] bg-cover bg-center"
          style={offerPopupImageUrl ? { backgroundImage: `url("${offerPopupImageUrl.replace(/"/g, "")}")` } : undefined}
          role="img"
          aria-label={previewLocale === "ar" ? offerPopupImageAltAr || offerPopupImageAlt : offerPopupImageAlt}
        >
          <div className="absolute inset-0 flex flex-col justify-end gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 text-[#f7f4ec]">
            {eyebrow ? <p className="font-heading text-[9px] uppercase tracking-[0.28em] text-[#c8a96a]">{eyebrow}</p> : null}
            <p className="font-heading text-[20px] leading-tight">{heading || "—"}</p>
            {body ? <p className="text-[12px] leading-relaxed text-[#d8d2c4]">{body}</p> : null}
            <p className="mt-1 border-t border-[#c8a96a]/40 pt-2 text-[12px] text-[#c8a96a]">{promise}</p>
          </div>
          {!offerPopupEnabled ? (
            <span className="absolute start-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] text-[#f7f4ec]">Popup off</span>
          ) : null}
        </div>
        <p className="text-[11px] leading-relaxed text-ground-subtle">Approximate. Open the shop in a private window to see the real popup.</p>
      </aside>
    </form>
  );
}
