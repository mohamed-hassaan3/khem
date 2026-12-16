"use client";

/**
 * One "Save all changes" bar for a whole page (Stage 9.1,
 * prompts/admin-website-redesign.md).
 *
 * Every editor inside registers with the unsaved-changes provider through
 * `useUnsavedGuard`, as it always has. This frame only reads the provider's
 * `dirtyCount` and calls `saveAll()` — the same path the "Save your changes?"
 * dialog uses — so a page with ten rows has one button, and an edit made in
 * any of them is saved the same way.
 *
 * Discard remounts the children (`resetKey`), which drops every edit back to
 * what the server sent. A refused save scrolls to the first error; the row
 * editors open themselves when they hold one.
 *
 * Editors that find themselves inside a frame hide their own Save buttons
 * (`useInSaveAllFrame()`); outside one they keep them, so a component can be
 * reused on a page that has not moved to one save yet.
 */

import { Loader2 } from "lucide-react";
import { createContext, Fragment, useContext, useRef, useState } from "react";

import { useUnsavedChanges } from "@/src/providers/unsaved-changes-provider";

const FrameContext = createContext(false);

/** True inside a {@link SaveAllFrame}: the page saves, not the editor. */
export function useInSaveAllFrame(): boolean {
  return useContext(FrameContext);
}

export default function SaveAllFrame({
  children,
  noun = "item",
}: {
  children: React.ReactNode;
  /** Singular, for "Unsaved changes in 2 entries". */
  noun?: string;
}) {
  const { dirtyCount, saveAll } = useUnsavedChanges();
  const [resetKey, setResetKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const area = useRef<HTMLDivElement | null>(null);

  async function save() {
    setSaving(true);
    setFailed(false);
    const ok = await saveAll().finally(() => setSaving(false));
    if (ok) return;
    setFailed(true);
    // Errors render on the next commit (and open their row), so look after it.
    window.setTimeout(() => {
      area.current
        ?.querySelector<HTMLElement>(".field-error, [aria-invalid='true'], [role='alert']")
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 90);
  }

  const plural = dirtyCount === 1 ? noun : `${noun}s`.replace(/ys$/, "ies").replace(/ss$/, "sses");

  return (
    <FrameContext.Provider value={true}>
      <div ref={area} className="pb-24">
        <Fragment key={resetKey}>{children}</Fragment>
      </div>

      {dirtyCount > 0 || saving ? (
        <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 px-3 lg:bottom-4 lg:ps-[calc(16rem+1.5rem)] lg:pe-6">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-ground-border bg-ivory px-4 py-3 shadow-3">
            <p className="text-[13px] text-ground" aria-live="polite">
              {failed ? (
                <span className="text-danger">Not saved — fix the highlighted field and save again.</span>
              ) : (
                <>
                  Unsaved changes in <strong className="font-medium">{dirtyCount}</strong> {plural}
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
    </FrameContext.Provider>
  );
}
