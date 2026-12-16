"use client";

/**
 * How the announcement bar rotates, and how the offer popup behaves.
 *
 * One form for one row, saved in one write. Splitting the bar and the popup into
 * two screens would let a half-saved pair leave the bar in carousel mode with an
 * interval the editor chose for the marquee.
 *
 * ## What is deliberately not on this screen
 *
 * The **discount percentage**. The popup promises whatever the live welcome
 * offer is worth, read from `discounts."isWelcome"` at render time, and it is
 * edited in the discount editor beside its grants and its redemption ledger.
 * Putting a second percentage here would create two numbers that must agree and
 * no mechanism to make them.
 */

import Link from "@/src/components/admin/AdminLink";
import { useState, useTransition } from "react";

import { saveMarketingSettings } from "@/src/actions/admin/marketing";
import {
  AdminButton,
  AdminResultNotice,
  AdminSelect,
  AdminToggle,
} from "@/src/components/admin/fields";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { localizePath, type Locale } from "@/src/lib/i18n/config";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminMarketingSettings } from "@/src/types/marketing";

const MODE_OPTIONS = [
  { value: "STATIC", label: "Static — the first live announcement only" },
  { value: "CAROUSEL", label: "Carousel — one at a time, on an interval" },
  { value: "MARQUEE", label: "Marquee — a continuous drift" },
] as const;

/** The three intervals the brief names, plus the two either side of them. */
const INTERVAL_OPTIONS = [
  { value: "2000", label: "2 seconds" },
  { value: "3000", label: "3 seconds" },
  { value: "5000", label: "5 seconds" },
  { value: "8000", label: "8 seconds" },
  { value: "12000", label: "12 seconds" },
] as const;


export default function MarketingSettingsForm({
  settings,
  locale,
}: {
  settings: AdminMarketingSettings;
  locale: Locale;
}) {
  const [announcementsEnabled, setAnnouncementsEnabled] = useState(
    settings.announcementsEnabled,
  );
  const [announcementMode, setAnnouncementMode] = useState<string>(
    settings.announcementMode,
  );
  const [announcementIntervalMs, setAnnouncementIntervalMs] = useState(
    String(settings.announcementIntervalMs),
  );

  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const payload = {
    announcementsEnabled,
    announcementMode,
    announcementIntervalMs,
  };

  const { toast } = useAdminToast();

  const { markSaved } = useUnsavedGuard({
    payload,
    save: () => persist(),
    pending: isPending,
  });

  async function persist(): Promise<boolean> {
    setResult(null);

    const outcome = await saveMarketingSettings(payload);

    if (outcome.ok) toast(outcome.message);
    setResult(outcome.ok ? null : outcome);
    if (outcome.ok) markSaved();

    return outcome.ok;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await persist();
        });
      }}
      className="max-w-3xl space-y-8"
    >
      <AdminResultNotice result={result} />

      <section className="space-y-4 md:space-y-6">
        <h2 className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">
          The announcement bar
        </h2>

        <AdminToggle
          id="announcementsEnabled"
          label="Show the bar"
          description="Off hides it everywhere, whatever the individual announcements say. With it on, the bar appears only while at least one announcement is live."
          checked={announcementsEnabled}
          onChange={setAnnouncementsEnabled}
        />

        <div className="grid gap-4 md:gap-6 sm:grid-cols-2">
          <AdminSelect
            id="announcementMode"
            label="How it rotates"
            value={announcementMode}
            onChange={setAnnouncementMode}
            options={[...MODE_OPTIONS]}
            error={fieldErrors.announcementMode}
            hint="With one live announcement all three read the same — there is nowhere to rotate to."
          />
          <AdminSelect
            id="announcementIntervalMs"
            label="Carousel interval"
            value={announcementIntervalMs}
            onChange={setAnnouncementIntervalMs}
            options={[...INTERVAL_OPTIONS]}
            error={fieldErrors.announcementIntervalMs}
            hint="Ignored in Static and Marquee. The marquee's speed comes from how many announcements are live."
          />
        </div>
      </section>

      {/* The popup moved to Benefits → Welcome gift in Stage 5
          (prompts/admin-people-and-benefits.md): its words, photograph and
          timing are saved there with the gift they promise. */}
      <p className="rounded-lg border border-gold/40 bg-gold/5 px-4 py-3 text-[13px] leading-relaxed text-ground">
        The welcome popup — what it promises, its words, photograph and timing — is now on{" "}
        <Link href={localizePath(locale, "/admin/benefits/welcome")} className="text-ground-accent">
          Benefits → Welcome gift
        </Link>
        , beside the gift itself.
      </p>

      <AdminButton type="submit" disabled={isPending}>
        {isPending ? "Saving" : "Save settings"}
      </AdminButton>
    </form>
  );
}
