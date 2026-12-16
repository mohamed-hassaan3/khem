"use client";

import { useEffect, useRef, useState } from "react";

import { Loader2, PencilLine } from "lucide-react";
import type { PendingNavigation } from "@/src/providers/unsaved-changes-provider";

/**
 * "You have unsaved changes." — §12.1's dialog, in the house's register.
 *
 * Three answers: **Save and continue** (the one somebody almost always wants,
 * strongest, focused, first on a phone), **Keep editing** (Escape does the
 * same), and **Leave without saving**, a quiet red text action.
 *
 * Saves **every** dirty editor on the screen, not just one — see the provider's
 * header for why a screen can hold several.
 *
 * ## Save does not navigate on a failed save
 *
 * The button awaits the editor's own save and leaves only when it reports
 * success. A dialog that navigated away from a validation error would take the
 * editor's work *and* the explanation of why it was refused — worse than having
 * no dialog at all. On failure this closes and leaves the form showing its own
 * error, which is where the error already renders.
 *
 * ## A real `<dialog>`
 *
 * `showModal()` gives focus containment, the top layer, and `Escape` for free —
 * all three correctly, which hand-rolled modals in this codebase's past have
 * not. `Escape` is Cancel by definition, so the `cancel` event closes.
 *
 * Focus returns to whatever opened it, which the element remembers by itself.
 */

export default function UnsavedChangesDialog({
  pending,
  onClose,
}: {
  pending: PendingNavigation | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (pending && !dialog.open) dialog.showModal();
    if (!pending && dialog.open) dialog.close();
  }, [pending]);

  function discard() {
    const proceed = pending?.proceed;
    onClose();
    proceed?.();
  }

  async function saveThenGo() {
    if (!pending || saving) return;

    setSaving(true);
    let ok = false;

    try {
      ok = await pending.save();
    } finally {
      setSaving(false);
    }

    const proceed = pending.proceed;
    onClose();

    // Only on success. A refused save keeps the editor where the error is.
    if (ok) proceed();
  }

  const busy = saving || (pending?.pending ?? false);

  /*
   * Redesigned 2026-12-16 (prompts/admin-people-and-benefits.md, Stage 7
   * request): the button people almost always want is now the strongest one
   * and comes first on a phone; leaving without saving is a quiet text action
   * in red rather than the loudest box on the screen; the words say what
   * happens instead of asking a question. Behaviour is unchanged.
   */
  return (
    <dialog
      ref={ref}
      aria-labelledby="unsaved-title"
      aria-describedby="unsaved-body"
      onCancel={(event) => {
        // Escape is "Keep editing". Prevented and handled here so the close
        // path is one function rather than two that can drift apart.
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(92vw,32rem)] overflow-hidden rounded-xl border border-ground-border bg-ivory p-0 text-ground shadow-3 backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="px-6 pb-6 pt-7 sm:px-7">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-ground-accent"
          >
            <PencilLine size={17} strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <h2 id="unsaved-title" className="font-heading text-[19px] leading-snug tracking-[0.02em] text-ground">
              Save your changes?
            </h2>
            <p id="unsaved-body" className="mt-1.5 text-[13px] leading-relaxed text-ground-muted">
              You edited this page and haven&rsquo;t saved yet. If you leave now, those edits will be lost.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-ground-border bg-stone/50 px-6 py-4 sm:flex-row sm:items-center sm:px-7">
        <button
          type="button"
          disabled={busy}
          onClick={discard}
          className="h-11 cursor-pointer whitespace-nowrap rounded-lg bg-transparent px-3 text-[13px] text-danger transition-colors duration-300 hover:bg-danger/10 disabled:opacity-40 sm:me-auto sm:px-2"
        >
          Leave without saving
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="h-11 cursor-pointer whitespace-nowrap rounded-lg border border-ground-border bg-transparent px-4 text-[13px] text-ground transition-colors duration-300 hover:border-gold/40 disabled:opacity-40"
        >
          Keep editing
        </button>

        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={() => void saveThenGo()}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-ground bg-ground px-5 text-[13px] text-ground-bg transition-opacity duration-300 hover:opacity-90 disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 size={14} strokeWidth={1.75} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
              Saving…
            </>
          ) : (
            "Save and continue"
          )}
        </button>
      </div>
    </dialog>
  );
}
