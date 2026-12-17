"use client";

import { useState, useTransition } from "react";

import { sendTestLetter, updateEmailBanner, type EmailBannerResult } from "@/src/actions/admin/email-banners";
import AdminCard from "@/src/components/admin/AdminCard";
import MediaUpload from "@/src/components/admin/MediaUpload";
import {
  AdminButton,
  AdminInput,
  AdminResultNotice,
  AdminToggle,
  HINT_CLASS,
} from "@/src/components/admin/fields";
import { emailBannerSrc, type EmailBannerKey, type EmailBannerSetting } from "@/src/lib/email/banners";

/**
 * One letter's photograph, in Admin → Content → Emails
 * (prompts/email-banners-admin.md).
 *
 * Saved on its own, card by card: each letter is a separate decision, and a
 * test should always send what is saved — which is why the test buttons wait
 * while there are unsaved changes.
 */
export default function EmailBannerEditor({
  bannerKey,
  title,
  description,
  initial,
  lastChanged,
}: {
  bannerKey: EmailBannerKey;
  title: string;
  description: string;
  initial: EmailBannerSetting;
  /** "Last changed by … on …", or null when still the default. */
  lastChanged: string | null;
}) {
  const [saved, setSaved] = useState(initial);
  const [imageUrl, setImageUrl] = useState(initial.imageUrl);
  const [alt, setAlt] = useState(initial.alt);
  const [altAr, setAltAr] = useState(initial.alt_ar);
  const [enabled, setEnabled] = useState(initial.enabled);

  const [result, setResult] = useState<EmailBannerResult | null>(null);
  const [isSaving, startSave] = useTransition();
  const [isTesting, startTest] = useTransition();

  const dirty =
    imageUrl !== saved.imageUrl || alt !== saved.alt || altAr !== saved.alt_ar || enabled !== saved.enabled;

  const fieldError = (field: string) =>
    result && !result.ok && result.field === field ? result.message : undefined;

  function save() {
    setResult(null);
    startSave(async () => {
      const next = { imageUrl, alt, alt_ar: altAr, enabled };
      const outcome = await updateEmailBanner({ key: bannerKey, ...next });
      setResult(outcome);
      if (outcome.ok) setSaved({ ...next, alt: alt.trim(), alt_ar: altAr.trim() });
    });
  }

  function test(locale: "en" | "ar") {
    setResult(null);
    startTest(async () => {
      setResult(await sendTestLetter({ key: bannerKey, locale }));
    });
  }

  const busy = isSaving || isTesting;

  return (
    <AdminCard title={title} hint={description}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div className="space-y-3">
          {/* The slot as the letter shows it: 600×330. */}
          <div className="relative aspect-[600/330] w-full overflow-hidden border border-ground-border bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element -- a Cloudinary URL shown as the email will show it */}
            <img
              src={emailBannerSrc(imageUrl)}
              alt={alt}
              className={`h-full w-full object-cover transition-opacity duration-500 ${enabled ? "opacity-100" : "opacity-30"}`}
            />
            {!enabled ? (
              <span className="absolute inset-0 flex items-center justify-center font-heading text-[10px] uppercase tracking-[0.2em] text-ivory">
                Hidden in this letter
              </span>
            ) : null}
          </div>
          <MediaUpload
            kind="image"
            purpose="gallery"
            compact
            folder="khem/email"
            onUploaded={(media) => setImageUrl(media.url)}
          />
          <p className={HINT_CLASS}>Wide photographs work best. It is cropped to 600 × 330.</p>
        </div>

        <div className="min-w-0 space-y-4">
          <AdminToggle
            id={`${bannerKey}-enabled`}
            label="Show in this letter"
            description="Off sends the letter without a photograph."
            checked={enabled}
            onChange={setEnabled}
          />
          <AdminInput
            id={`${bannerKey}-alt`}
            label="Description — English"
            value={alt}
            onChange={setAlt}
            error={fieldError("alt")}
            hint="Read aloud, and shown when a mail app hides images."
          />
          <AdminInput
            id={`${bannerKey}-alt_ar`}
            label="Description — Arabic"
            value={altAr}
            onChange={setAltAr}
            error={fieldError("alt_ar")}
            dir="rtl"
          />
          {fieldError("imageUrl") ? <p className="field-error">{fieldError("imageUrl")}</p> : null}

          <div className="flex flex-wrap items-center gap-3">
            <AdminButton onClick={save} disabled={!dirty || busy}>
              {isSaving ? "Saving" : "Save"}
            </AdminButton>
            <AdminButton variant="ghost" onClick={() => test("en")} disabled={dirty || busy}>
              {isTesting ? "Sending" : "Send me a test"}
            </AdminButton>
            <AdminButton variant="ghost" onClick={() => test("ar")} disabled={dirty || busy}>
              Test in Arabic
            </AdminButton>
          </div>
          {dirty ? <p className={HINT_CLASS}>Save first: the test sends what is saved.</p> : null}
          {lastChanged ? <p className={HINT_CLASS}>{lastChanged}</p> : null}

          <AdminResultNotice result={result} />
        </div>
      </div>
    </AdminCard>
  );
}
