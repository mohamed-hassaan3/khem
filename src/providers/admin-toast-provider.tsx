"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

/**
 * Notices for the desk — every outcome lands where the editor is looking.
 * (prompts/admin-notices-and-profile-order.md)
 *
 * ## The rule this enforces
 *
 * **Successes leave; failures stay — and both are in view.** A success is a
 * receipt ("Saved.") and disappears after four seconds. A failure is work: it
 * stays at the bottom of the screen until it is dismissed, the same form is
 * submitted again, or that form next succeeds.
 *
 * Failures used to live only in an `AdminNotice` above the form. On a long form
 * the Save button is at the bottom, so a failed save looked like nothing
 * happened — the reason was off-screen at the top. The inline notice is still
 * rendered (it is the record beside the form); the toast is the alert in view,
 * and its "Show" button takes the editor to the field that needs them.
 *
 * ## Keys
 *
 * A failure carries the key of the thing that raised it (one form, one row
 * control). A second failure from the same key replaces the first rather than
 * stacking a duplicate, and `clear(key)` removes it when that form is resubmitted
 * or succeeds.
 *
 * ## No dependency
 *
 * A toast is a list, a timer and a live region; AGENTS.md §6 names no toast
 * package.
 */

export type AdminToastTone = "success" | "error";

export interface AdminToast {
  id: number;
  tone: AdminToastTone;
  message: string;
  /** Who raised it — errors only; a newer error with the same key replaces it. */
  key: string | null;
  /** Where "Show" goes: a form, a row, or the inline notice. */
  target: HTMLElement | null;
}

export interface AdminErrorOptions {
  /** Identifies the form or control, so a retry replaces rather than stacks. */
  key?: string;
  /**
   * Where "Show" should take the editor. If it contains an invalid field
   * (`aria-invalid="true"`), the first one is scrolled to and focused;
   * otherwise the element itself is scrolled into view.
   */
  target?: HTMLElement | null;
}

interface AdminToastValue {
  toasts: readonly AdminToast[];
  /** Raise a transient confirmation. */
  toast: (message: string) => void;
  /** Raise a failure that stays until dismissed, retried or resolved. */
  toastError: (message: string, options?: AdminErrorOptions) => void;
  /** Remove the failure raised under this key, if any. */
  clear: (key: string) => void;
  dismiss: (id: number) => void;
}

const AdminToastContext = createContext<AdminToastValue | null>(null);

/** How long a confirmation stands before it goes. */
const LIFETIME_MS = 4_000;

/** More than this and the stack covers the form it is reporting on. */
const MAX_VISIBLE = 3;

/** Oldest successes go first; failures are dropped only when nothing else can. */
function capped(list: readonly AdminToast[]): readonly AdminToast[] {
  const next = [...list];
  while (next.length > MAX_VISIBLE) {
    const success = next.findIndex((entry) => entry.tone === "success");
    next.splice(success === -1 ? 0 : success, 1);
  }
  return next;
}

export function AdminToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<readonly AdminToast[]>([]);
  // Monotonic, so two identical messages in the same millisecond stay distinct.
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const clear = useCallback((key: string) => {
    setToasts((current) => current.filter((entry) => entry.key !== key));
  }, []);

  const toast = useCallback(
    (message: string) => {
      const id = (nextId.current += 1);
      setToasts((current) =>
        capped([...current, { id, tone: "success", message, key: null, target: null }]),
      );

      /*
       * A plain timeout rather than an effect per toast: the toast owns its own
       * lifetime, and tying it to a component's render cycle would restart the
       * clock every time the dashboard re-rendered underneath it.
       */
      setTimeout(() => dismiss(id), LIFETIME_MS);
    },
    [dismiss],
  );

  const toastError = useCallback((message: string, options: AdminErrorOptions = {}) => {
    const id = (nextId.current += 1);
    const key = options.key ?? null;
    setToasts((current) =>
      capped([
        ...current.filter((entry) => key === null || entry.key !== key),
        { id, tone: "error", message, key, target: options.target ?? null },
      ]),
    );
  }, []);

  const value = useMemo<AdminToastValue>(
    () => ({ toasts, toast, toastError, clear, dismiss }),
    [toasts, toast, toastError, clear, dismiss],
  );

  return (
    <AdminToastContext.Provider value={value}>
      {children}
    </AdminToastContext.Provider>
  );
}

/**
 * The toaster, or a no-op.
 *
 * Not a throw, for the same reason `useUnsavedChanges` is not: an editor
 * rendered outside the shell should lose its confirmation, not crash.
 */
export function useAdminToast(): AdminToastValue {
  return (
    useContext(AdminToastContext) ?? {
      toasts: [],
      toast: () => {},
      toastError: () => {},
      clear: () => {},
      dismiss: () => {},
    }
  );
}
