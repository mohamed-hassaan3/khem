"use client";

/**
 * The page-change indicator: the current page stays where it is, a small
 * falcon-in-a-ring turns at the foot of the screen while the next page loads,
 * and the new page opens at its top once it is ready (owner, 2026-12-04).
 *
 * It replaces the shared `[locale]/loading.tsx` screen, which swapped the page
 * for a centred spinner the instant a link was pressed — so the visitor was
 * thrown to the top of an empty page before anything had arrived. Search and
 * the dashboard keep their own skeletons; everything else — the collection
 * pages too, since Phase 3 (owner, 2026-12-06) — waits on the page the visitor
 * is reading.
 *
 * App Router has no global navigation events, so the site's one link,
 * `<LocaleLink>`, announces each client-side navigation to another page through
 * Next's `onNavigate` (`NAVIGATION_START_EVENT`) — which already excludes new
 * tabs, modified clicks and same-page hashes. A click listener cannot do this:
 * `<Link>` cancels the click itself before a document listener sees it. The
 * loader ends when the address changes; a safety timer clears it if a
 * navigation never lands.
 *
 * Hidden for its first 150 ms (`.khem-spinner`), so a prefetched page that
 * opens at once never flashes it. Under reduced motion the ring stands still.
 */
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import falcon from "@/public/logo/logo-transparent.webp";
import { usePublicPathname } from "@/src/hooks/use-public-pathname";
import { NAVIGATION_START_EVENT } from "@/src/lib/navigation-events";
import { useDictionary } from "@/src/providers/i18n-provider";

const SAFETY_MS = 15_000;

export default function NavigationProgress() {
  const pathname = usePublicPathname();
  const query = useSearchParams().toString();
  const here = query ? `${pathname}?${query}` : pathname;
  /*
   * The address the visitor clicked away *from*. Loading is derived, not set
   * and reset: it is true only while the address is still that one, so the
   * moment the new page commits it ends by itself.
   */
  const [leaving, setLeaving] = useState<string | null>(null);
  const pending = leaving !== null && leaving === here;
  const label = useDictionary().common.loading;

  useEffect(() => {
    const onStart = () => setLeaving(window.location.pathname + window.location.search);
    window.addEventListener(NAVIGATION_START_EVENT, onStart);
    return () => window.removeEventListener(NAVIGATION_START_EVENT, onStart);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setLeaving(null), SAFETY_MS);
    return () => clearTimeout(timer);
  }, [pending]);

  if (!pending) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-[1060] flex justify-center"
    >
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="khem-spinner relative grid size-14 place-items-center rounded-full border border-ground-border bg-ivory/85 shadow-[0_10px_30px_rgba(13,13,13,0.12)] backdrop-blur-md"
      >
        <svg viewBox="0 0 56 56" className="absolute inset-1 size-12">
          <circle cx="28" cy="28" r="27" fill="none" stroke="var(--color-border-light)" strokeWidth="1" />
          <circle
            className="khem-spinner-arc"
            cx="28"
            cy="28"
            r="27"
            fill="none"
            stroke="var(--color-gold-deep)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="42 128"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <Image src={falcon} alt="" width={20} height={24} sizes="20px" className="relative h-6 w-auto" />
      </div>
    </div>
  );
}
