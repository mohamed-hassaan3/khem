"use client";

import { Check, CircleAlert, X } from "lucide-react";

import { useAdminToast, type AdminToast } from "@/src/providers/admin-toast-provider";

/**
 * Where every outcome appears: the bottom of the screen, in front of the editor.
 * (prompts/admin-notices-and-profile-order.md)
 *
 * Bottom-end on desktop; on a phone, full width inside the gutter and above the
 * bottom bar. Never over the sticky header — it holds the rail toggle and the
 * bell, and a notice that covered either would take a control away.
 *
 * Two live regions, both always mounted (a region added to the DOM at the moment
 * it fills is frequently missed): failures are announced assertively, successes
 * politely. Failures sit nearest the edge, where the eye lands after Save.
 *
 * A failure's **Show** goes to the first invalid field of the form that raised
 * it (and focuses it), or to that form's inline notice.
 */
export default function AdminToaster() {
  const { toasts, dismiss } = useAdminToast();
  const successes = toasts.filter((entry) => entry.tone === "success");
  const errors = toasts.filter((entry) => entry.tone === "error");

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-1002 flex flex-col gap-2 sm:inset-x-auto sm:end-4 sm:w-[24rem] lg:bottom-6 lg:end-6">
      <div aria-live="polite" className="flex flex-col gap-2">
        {successes.map((entry) => (
          <ToastCard key={entry.id} entry={entry} onDismiss={dismiss} />
        ))}
      </div>
      <div aria-live="assertive" className="flex flex-col gap-2">
        {errors.map((entry) => (
          <ToastCard key={entry.id} entry={entry} onDismiss={dismiss} />
        ))}
      </div>
    </div>
  );
}

function ToastCard({ entry, onDismiss }: { entry: AdminToast; onDismiss: (id: number) => void }) {
  const isError = entry.tone === "error";

  function show() {
    const target = entry.target;
    if (!target || !target.isConnected) {
      onDismiss(entry.id);
      return;
    }

    const scope = target.closest("form") ?? target;
    const invalid = scope.querySelector<HTMLElement>('[aria-invalid="true"]');
    const destination = invalid ?? target;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    destination.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    if (invalid) invalid.focus({ preventScroll: true });
  }

  return (
    <div
      className={`khem-rise pointer-events-auto flex items-start gap-3 border bg-ivory px-4 py-3 shadow-3 [animation-duration:450ms] ${
        isError ? "border-danger/40 border-s-2 border-s-danger" : "border-gold/30"
      }`}
    >
      {isError ? (
        <CircleAlert size={15} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-danger" />
      ) : (
        <Check size={14} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-ground-accent" />
      )}

      <div className="min-w-0 flex-1">
        <p className={`text-[12px] leading-relaxed ${isError ? "text-danger" : "text-ground"}`}>
          {entry.message}
        </p>
        {isError && entry.target ? (
          <button
            type="button"
            onClick={show}
            className="mt-1.5 cursor-pointer font-heading text-[10px] uppercase tracking-[0.2em] text-ground underline decoration-danger/40 underline-offset-4 transition-colors duration-300 hover:text-danger"
          >
            Show
          </button>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(entry.id)}
        aria-label="Dismiss"
        className="-me-1 shrink-0 cursor-pointer p-1 text-ground-muted transition-colors duration-300 hover:text-ground-accent"
      >
        <X size={13} strokeWidth={1.5} />
      </button>
    </div>
  );
}
