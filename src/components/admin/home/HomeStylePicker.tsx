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

const DESCRIPTIONS: Record<HomeStyle, string> = {
  CLASSIC:
    "Centred wordmark or a full-screen campaign, sliders, and one dark New Arrival band.",
  EDITORIAL:
    "Headline beside a portrait frame, more white space, and calm grids instead of sliders.",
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

  return (
    <div aria-hidden="true" className="flex h-36 flex-col overflow-hidden rounded-md border border-sand bg-ivory">
      <div className="grid flex-[1.4] grid-cols-2 gap-2.5 border-b border-sand px-3.5 py-3">
        <div className="flex flex-col justify-center gap-1.5">
          <div className="h-1.5 w-[70%] bg-ink" />
          <div className="h-1.5 w-1/2 bg-gold-deep" />
          <div className="my-1 h-px w-6 bg-gold" />
          <div className="h-0.75 w-4/5 bg-border-light" />
          <div className="h-0.75 w-3/5 bg-border-light" />
        </div>
        <div className="rounded-[2px] bg-ink/85" />
      </div>
      <div className="grid flex-1 grid-cols-4 gap-2 bg-sand px-3.5 py-3">
        <div className="bg-border-light" />
        <div className="bg-border-light" />
        <div className="bg-border-light" />
        <div className="bg-border-light" />
      </div>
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
