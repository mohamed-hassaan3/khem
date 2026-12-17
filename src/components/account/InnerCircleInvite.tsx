"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";

import { setMarketingPreference } from "@/src/actions/preferences";
import type { Locale } from "@/src/lib/i18n/config";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * "Join the Inner Circle" — a one-tap invitation for a signed-in customer who
 * has not joined (prompts/inner-circle-invitations.md).
 *
 * Rendered only when the server knows the customer is signed in and their
 * news-and-offers switch is off. Joining is exactly that switch turned on
 * (`setMarketingPreference`), so Clerk, the `"User"` mirror and the list stay
 * in step — there is no second way in. Never pre-ticked, never automatic.
 *
 * After joining it stays as a quiet confirmation until the page is left; on the
 * next visit the server no longer renders it.
 */
export default function InnerCircleInvite({
  locale,
  compact = false,
}: {
  locale: Locale;
  /** Tighter, for the order-confirmed page. */
  compact?: boolean;
}) {
  const copy = useDictionary().innerCircle;
  const [state, setState] = useState<"idle" | "joined" | "failed">("idle");
  const [isPending, startTransition] = useTransition();

  function join() {
    startTransition(async () => {
      const result = await setMarketingPreference({ marketingOptIn: true, locale });
      setState(result.ok ? "joined" : "failed");
    });
  }

  return (
    <section
      aria-live="polite"
      className={`rounded-lg border border-gold/40 bg-stone text-start ${compact ? "px-5 py-5" : "px-5 py-6 lg:px-7 lg:py-7"}`}
    >
      <p className="font-heading text-[10px] uppercase tracking-[0.24em] text-ground-accent rtl:text-[12px] rtl:normal-case rtl:tracking-normal">
        {copy.eyebrow}
      </p>

      {state === "joined" ? (
        <div className="mt-3 flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gold text-white"
          >
            <Check size={13} strokeWidth={1.75} />
          </span>
          <p className="text-sm leading-relaxed text-ground">
            {copy.joined}
            <span className="mt-1 block text-xs text-ground-muted">{copy.joinedNote}</span>
          </p>
        </div>
      ) : (
        <>
          <h2
            className={`mt-2 font-heading text-ground ${compact ? "text-lg" : "text-xl lg:text-2xl"} rtl:tracking-normal`}
          >
            {copy.heading}
          </h2>
          <p className="mt-2 max-w-prose text-[13px] leading-relaxed text-ground-muted">
            {copy.body}
          </p>
          <button
            type="button"
            onClick={join}
            disabled={isPending}
            className={`btn btn-primary mt-4 ${compact ? "w-full justify-center" : ""}`}
          >
            {isPending ? copy.joining : copy.join}
          </button>
          {state === "failed" ? (
            <p role="alert" className="mt-3 text-xs text-danger">
              {copy.failed}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
