"use client";

/**
 * The product page as tabs, with one Save for everything.
 *
 * (prompts/admin-catalogue-redesign.md, Stage 8.2, mockup B.) The three
 * editors (details, gallery, story & media) keep their own validation and
 * their own server actions; what changes is how they are presented and saved:
 *
 *  - **Tabs** hide the other tabs' blocks with `[data-active-tab]` CSS
 *    (`globals.css`). Nothing unmounts, so switching tabs never loses typing.
 *  - **One Save bar** appears when anything is unsaved and saves every dirty
 *    editor in order through the unsaved-changes provider, stopping at the
 *    first refusal. A refusal opens the tab that holds the first error.
 *  - **Discard** remounts the editors from what was loaded, so nothing is
 *    written and nothing is kept.
 *  - The **ready-to-sell checklist** is the same check as the Products list
 *    dots (`lib/admin/product-readiness.ts`); it warns, it never blocks.
 */

import { Loader2 } from "lucide-react";
import { Fragment, useRef, useState } from "react";

import type { ReadinessCheck } from "@/src/lib/admin/product-readiness";
import { useUnsavedChanges } from "@/src/providers/unsaved-changes-provider";

export type ProductTab = "essentials" | "words" | "scent" | "photos" | "visibility";

const TABS: readonly { value: ProductTab; label: string }[] = [
  { value: "essentials", label: "Essentials" },
  { value: "words", label: "Words · EN / AR" },
  { value: "scent", label: "Scent" },
  { value: "photos", label: "Photos & film" },
  { value: "visibility", label: "Visibility" },
];

const CHECK_TAB: Record<ReadinessCheck["key"], ProductTab> = {
  cost: "essentials",
  photos: "photos",
  stock: "essentials",
  arabic: "words",
};

const DOT: Record<ReadinessCheck["level"], string> = {
  ok: "bg-success",
  warn: "bg-warning",
  missing: "bg-danger",
};

export default function ProductEditor({
  checks,
  photoCount,
  showScent,
  children,
}: {
  checks: readonly ReadinessCheck[];
  photoCount: number;
  /** False for sets and gifts, which have no notes or materials. */
  showScent: boolean;
  children: React.ReactNode;
}) {
  const [tab, setTab] = useState<ProductTab>("essentials");
  const [resetKey, setResetKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const panel = useRef<HTMLDivElement | null>(null);
  const { dirtyCount, saveAll } = useUnsavedChanges();

  const ready = checks.filter((check) => check.level === "ok").length;
  const tabs = TABS.filter((item) => showScent || item.value !== "scent");

  async function save() {
    setSaving(true);
    setFailed(false);
    const ok = await saveAll().finally(() => setSaving(false));
    if (ok) return;
    setFailed(true);
    // Open the tab that holds the first error, so the reason is on screen. The
    // editors render their errors on the next commit, so look after it.
    window.setTimeout(() => {
      const error = panel.current?.querySelector<HTMLElement>(".field-error, [aria-invalid='true']");
      const owner = error?.closest<HTMLElement>("[data-tab]")?.dataset.tab?.split(" ")[0];
      if (owner && tabs.some((item) => item.value === owner)) setTab(owner as ProductTab);
      window.setTimeout(() => error?.scrollIntoView({ block: "center", behavior: "smooth" }), 30);
    }, 60);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0">
        <nav aria-label="Product sections" className="mb-6 flex flex-wrap gap-2">
          {tabs.map((item) => {
            const on = item.value === tab;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={on}
                onClick={() => setTab(item.value)}
                className={`inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-[13px] transition-colors duration-300 ${
                  on ? "border-ground bg-ground text-ground-bg" : "border-ground-border bg-transparent text-ground-muted hover:text-ground"
                }`}
              >
                {item.label}
                {item.value === "photos" ? <span className="ms-1.5 opacity-70">{photoCount}</span> : null}
              </button>
            );
          })}
        </nav>

        <div ref={panel} data-active-tab={tab} className="product-tabs">
          <Fragment key={resetKey}>{children}</Fragment>
        </div>
      </div>

      <aside className="space-y-3 xl:sticky xl:top-24 xl:self-start">
        <section className="rounded-lg border border-ground-border bg-stone/60 p-4">
          <p className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">Ready to sell</p>
          <p className="mt-1 font-heading text-[20px] text-ground-accent">
            {ready} of {checks.length}
          </p>
          <ul className="mt-3 space-y-2.5">
            {checks.map((check) => (
              <li key={check.key}>
                <button
                  type="button"
                  onClick={() => setTab(CHECK_TAB[check.key])}
                  className="flex w-full cursor-pointer items-start gap-2.5 bg-transparent text-start"
                >
                  <span aria-hidden="true" className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[check.level]}`} />
                  <span>
                    <span className="block text-[13px] text-ground">{check.label}</span>
                    <span className="block text-[12px] leading-snug text-ground-muted">{check.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-ground-subtle">
            A warning, never a block: the shop keeps selling while you finish. Figures update after saving.
          </p>
        </section>
      </aside>

      {dirtyCount > 0 || saving ? (
        <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 px-3 lg:bottom-4 lg:ps-[calc(16rem+1.5rem)] lg:pe-6">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-ground-border bg-ivory px-4 py-3 shadow-3">
            <p className="text-[13px] text-ground">
              {failed ? (
                <span className="text-danger">Not saved — fix the highlighted field and save again.</span>
              ) : (
                <>
                  Unsaved changes in <strong className="font-medium">{dirtyCount}</strong>{" "}
                  {dirtyCount === 1 ? "section" : "sections"}
                </>
              )}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setFailed(false);
                  setResetKey((value) => value + 1);
                }}
                className="h-10 cursor-pointer rounded-lg border border-ground-border bg-transparent px-4 text-[13px] text-ground transition-colors duration-300 hover:border-gold/40 disabled:opacity-40"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-ground bg-ground px-5 text-[13px] text-ground-bg transition-opacity duration-300 hover:opacity-90 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={14} strokeWidth={1.75} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                    Saving…
                  </>
                ) : (
                  "Save all changes"
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
