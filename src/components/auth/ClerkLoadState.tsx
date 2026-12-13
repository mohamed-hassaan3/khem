"use client";

import { ClerkFailed, ClerkLoading } from "@clerk/nextjs";
import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";

import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * What stands in for a Clerk form until it can draw itself.
 * (prompts/admin-newest-search-phone-auth-loading.md, finding D)
 *
 * `<SignIn>`, `<SignUp>` and `<UserProfile>` render nothing until Clerk's two
 * scripts have arrived (`src/lib/clerk-load.ts`). With nothing in their place
 * the visitor saw an empty frame — and when the scripts missed Clerk's
 * deadline, Clerk gave up for good and the frame stayed empty forever. So:
 *
 *  - **while loading** (`<ClerkLoading>`, status `"loading"`) — a skeleton of
 *    the card, the same measure and the same hairline, swept by the house's
 *    gold shimmer. After a few seconds a quiet line says the connection is
 *    slow and the form is still coming, so a long wait reads as progress
 *    rather than as a broken page.
 *  - **if Clerk gives up** (`<ClerkFailed>`, status `"error"`) — a panel that
 *    says so in plain words and offers **Try again**. A full reload is the
 *    retry: Clerk never re-requests a script once it has failed, and by now
 *    the browser has part of it cached, so the second attempt is faster.
 *
 * The two can never show together: Clerk's status is exactly one of them.
 * Rendered as a sibling of the Clerk component, inside its provider.
 */

/** When the "still loading" line appears. Most loads finish well before. */
const SLOW_AFTER_MS = 6000;

/**
 * When a quiet "Try again" joins it. Clerk reports failure only when its own
 * 45 s deadline passes — even for a request that failed outright — so this
 * lets a visitor whose network has clearly dropped retry sooner, while a slow
 * but live connection still gets the full 45 s if they simply wait.
 */
const RETRY_AFTER_MS = 20000;

export default function ClerkLoadState({ variant = "card" }: { variant?: "card" | "sheet" }) {
  return (
    <>
      <ClerkLoading>
        <LoadingSkeleton variant={variant} />
      </ClerkLoading>
      <ClerkFailed>
        <FailedPanel variant={variant} />
      </ClerkFailed>
    </>
  );
}

/** The frame both states share: the Clerk card's 400px measure and hairline. */
function frameClass(variant: "card" | "sheet"): string {
  return variant === "card"
    ? // `lg:w-100`: on desktop the card column is `w-auto`, sized by its
      // content — a skeleton of percentage widths would collapse in it.
      "w-full max-w-100 border border-ground-border bg-ivory px-6 py-9 sm:px-10 lg:w-100"
    : "w-full px-6 py-10 sm:px-10";
}

function Bar({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`khem-shimmer block rounded-[2px] bg-stone motion-reduce:animate-none ${className}`}
    />
  );
}

function LoadingSkeleton({ variant }: { variant: "card" | "sheet" }) {
  const copy = useDictionary().auth.load;
  const [slow, setSlow] = useState(false);
  const [offerRetry, setOfferRetry] = useState(false);

  useEffect(() => {
    const slowTimer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    const retryTimer = window.setTimeout(() => setOfferRetry(true), RETRY_AFTER_MS);
    return () => {
      window.clearTimeout(slowTimer);
      window.clearTimeout(retryTimer);
    };
  }, []);

  return (
    <div role="status" aria-busy="true" aria-label={copy.busy} className={frameClass(variant)}>
      {/* Heading and line beneath it. */}
      <Bar className="mx-auto h-5 w-44" />
      <Bar className="mx-auto mt-3 h-3 w-60 max-w-full" />

      {/* "Continue with Google". */}
      <Bar className="mt-8 h-10 w-full" />

      {/* "or" rule. */}
      <span aria-hidden="true" className="mt-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-ground-border" />
        <Bar className="h-2.5 w-5" />
        <span className="h-px flex-1 bg-ground-border" />
      </span>

      {/* Two fields. */}
      <Bar className="mt-6 h-2.5 w-24" />
      <Bar className="mt-2 h-10 w-full" />
      <Bar className="mt-5 h-2.5 w-20" />
      <Bar className="mt-2 h-10 w-full" />

      {/* The primary button. */}
      <Bar className="mt-7 h-10 w-full" />

      {/*
       * Reserved height, so the line appearing moves nothing. Faded in, never
       * slid: the wait is not an event.
       */}
      <div
        className={`mt-6 min-h-16 text-center transition-opacity duration-700 ease-luxury-bezier ${
          slow ? "opacity-100" : "opacity-0"
        }`}
      >
        <p className="text-[11px] leading-relaxed text-ground-muted rtl:text-[12px]">
          {slow ? copy.still : ""}
        </p>
        {offerRetry ? (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="khem-fade mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 bg-transparent font-heading text-[10px] uppercase tracking-[0.16em] text-ground-accent underline-offset-4 hover:text-ground hover:underline rtl:text-[12px] rtl:normal-case rtl:tracking-normal"
          >
            <RotateCw size={12} strokeWidth={1.5} aria-hidden="true" />
            {copy.retry}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function FailedPanel({ variant }: { variant: "card" | "sheet" }) {
  const copy = useDictionary().auth.load;

  return (
    <div role="alert" className={`${frameClass(variant)} text-center`}>
      <span aria-hidden="true" className="gold-line mx-auto mb-6 block" />
      <h2 className="font-heading text-xl font-normal leading-snug text-ground">{copy.slowTitle}</h2>
      <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-ground-muted">{copy.slowBody}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="btn btn-primary btn-sm mt-8 inline-flex min-h-11 items-center gap-2 max-sm:w-full max-sm:justify-center"
      >
        <RotateCw size={14} strokeWidth={1.5} aria-hidden="true" />
        {copy.retry}
      </button>
    </div>
  );
}
