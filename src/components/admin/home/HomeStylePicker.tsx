"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { setHomeStyle } from "@/src/actions/admin/landing";
import {
  PILL,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from "@/src/components/admin/home/ui";
import {
  HOME_STYLE_LABELS,
  HOME_STYLES,
  type HomeStyle,
} from "@/src/lib/landing-sections";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import { AdminFailureToast } from "@/src/components/admin/fields";

const DESCRIPTIONS: Record<HomeStyle, string> = {
  CLASSIC:
    "Centred wordmark or a full-screen campaign, sliders, and one dark New Arrival band.",
  EDITORIAL:
    "Every section is one full-screen photograph; each scroll slides the next over it, and the header stays put.",
};

/**
 * A drawn miniature of each style — no screenshots to keep current, just the
 * shape of the first screen and the band under it.
 */
function Thumbnail({ style }: { style: HomeStyle }) {
  if (style === "CLASSIC") {
    return (
      <div aria-hidden="true" className="flex h-36 flex-col overflow-hidden rounded-md border border-sand bg-ivory">
        <div className="flex flex-[1.4] items-center justify-center border-b border-sand">
          <div className="grid size-16 place-items-center rounded-full border border-border-light">
            <span className="font-heading text-[13px] tracking-[0.3em] text-ink">KHEM</span>
          </div>
        </div>
        <div className="flex flex-1 gap-1 bg-sand p-2">
          <div className="flex-1 bg-border-light" />
          <div className="flex-1 bg-border-light" />
          <div className="flex-1 bg-border-light" />
        </div>
        <div className="h-6 bg-ink" />
      </div>
    );
  }

  // Gallery: a photograph filling the frame, copy at its foot, the next
  // screen's edge sliding up over it.
  return (
    <div aria-hidden="true" className="relative h-36 overflow-hidden rounded-md border border-sand bg-[linear-gradient(135deg,#e6d6a8_0%,#b08d57_45%,#5c4a32_100%)]">
      <div className="absolute inset-x-0 top-0 h-4 bg-ink/45" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(13_13_13/0.55),transparent_70%)]" />
      <div className="absolute bottom-8 start-3.5 flex flex-col gap-1.5">
        <div className="h-0.75 w-10 bg-champagne" />
        <div className="h-1.5 w-24 bg-ivory" />
        <div className="h-1.5 w-16 bg-ivory" />
        <div className="mt-1 h-3 w-12 border border-gold-soft" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-5 bg-[linear-gradient(135deg,#2e6f73,#b08d57)] shadow-[0_-6px_12px_rgb(0_0_0/0.35)]" />
    </div>
  );
}

/**
 * Step 1 — which design visitors see.
 *
 * Picking a card only selects it; nothing goes live until "Make … live", and
 * the bar above that button says exactly what will happen. Each card carries
 * a Preview link to the real page in that style, visible to admins only.
 */
export default function HomeStylePicker({
  live,
  previewHrefs,
}: {
  live: HomeStyle;
  previewHrefs: Record<HomeStyle, string>;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [selected, setSelected] = useState<HomeStyle>(live);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const changed = selected !== live;

  function makeLive() {
    setError(null);
    startTransition(async () => {
      const outcome = await setHomeStyle({ style: selected });
      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }
      toast(outcome.message);
      router.refresh();
    });
  }

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">Page style</legend>

      <div className="grid gap-4 sm:grid-cols-2">
        {HOME_STYLES.map((style) => {
          const isSelected = selected === style;
          const isLive = live === style;

          return (
            <div
              key={style}
              className={`rounded-[10px] bg-ivory p-3.5 transition-colors duration-300 ${
                isSelected ? "outline-2 -outline-offset-2 outline-gold-deep" : "outline-1 -outline-offset-1 outline-border-light"
              }`}
            >
              <label className="block cursor-pointer">
                <span className="max-sm:hidden">
                  <Thumbnail style={style} />
                </span>
                <span className="mt-0 flex items-start gap-2.5 sm:mt-3.5">
                  <input
                    type="radio"
                    name="home-style"
                    value={style}
                    checked={isSelected}
                    onChange={() => setSelected(style)}
                    className="mt-0.5 size-4.5 shrink-0 accent-ink"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-ground">
                        {HOME_STYLE_LABELS[style]}
                      </span>
                      {isLive ? (
                        <span className={`${PILL} bg-success/15 text-[#2f5e2a]`}>Live now</span>
                      ) : isSelected ? (
                        <span className={`${PILL} bg-gold/20 text-gold-deep`}>
                          Selected, not saved
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-[12px] leading-relaxed text-ground-muted">
                      {DESCRIPTIONS[style]}
                    </span>
                  </span>
                </span>
              </label>
              <a
                href={previewHrefs[style]}
                target="_blank"
                rel="noopener"
                className="ms-7 mt-1.5 inline-flex min-h-9 items-center text-[12px] text-ground-accent underline-offset-4 hover:underline"
              >
                Preview ↗
                <span className="sr-only"> {HOME_STYLE_LABELS[style]} (opens in a new tab)</span>
              </a>
            </div>
          );
        })}
      </div>

      <AdminFailureToast message={error} />
      {error ? (
        <p role="alert" className="mt-4 text-[12px] text-danger">
          {error}
        </p>
      ) : null}

      {changed ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ground-border bg-ivory px-4 py-3.5">
          <p className="m-0 text-[13px] text-ground-muted">
            Visitors will see <strong className="text-ground">{HOME_STYLE_LABELS[selected]}</strong>{" "}
            as soon as you save. You can switch back at any time.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelected(live)}
              disabled={isPending}
              className={SECONDARY_BUTTON}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={makeLive}
              disabled={isPending}
              className={PRIMARY_BUTTON}
            >
              {isPending ? "Saving…" : `Make ${HOME_STYLE_LABELS[selected]} live`}
            </button>
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}
