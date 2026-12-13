"use client";

import { Phone } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { updateProfilePhone } from "@/src/actions/profile";
import { isValidPhone, normalisePhone } from "@/src/schemas/profile";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * Profile's phone row, beside the Clerk rows in the "Account" group.
 * (prompts/admin-newest-search-phone-auth-loading.md)
 *
 * Closed, it reads like its neighbours — icon, "Phone", the number or an
 * invitation to add one — with a gold "Add" / "Edit" where they have a
 * chevron, because this row edits in place instead of opening a sheet.
 *
 * Open, the row becomes a one-field form: Enter saves, Escape cancels, the
 * field is focused and its text selected so a typo can be retyped at once.
 * The number is checked here first (the same rule as the server, from
 * `src/schemas/profile.ts`) so a mistake is named before any round trip; the
 * server checks again and is the one that decides.
 *
 * The result is announced in a polite live region and fades after a few
 * seconds. Nothing in the row moves when it appears: the status line has its
 * own reserved height.
 */
const NOTICE_MS = 4000;

const GHOST_ACTION =
  "inline-flex min-h-11 cursor-pointer items-center bg-transparent p-0 font-heading text-[10px] uppercase tracking-[0.16em] text-ground-muted underline-offset-4 transition-colors duration-300 ease-luxury-bezier hover:text-ground-accent hover:underline disabled:cursor-default disabled:opacity-40";

export default function ProfilePhoneRow({ initial }: { initial: string | null }) {
  const copy = useDictionary().account.hub.profile;
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const [phone, setPhone] = useState<string | null>(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  useEffect(() => {
    if (notice === null) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function open() {
    setDraft(phone ?? "");
    setError(null);
    setNotice(null);
    setEditing(true);
  }

  function close() {
    setEditing(false);
    setError(null);
    // Back to the row that opened the form, once it has re-rendered.
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function save(value: string) {
    const next = normalisePhone(value);

    if (next.length > 0 && !isValidPhone(next)) {
      setError(copy.phoneInvalid);
      inputRef.current?.focus();
      return;
    }

    // Nothing changed: close without a round trip.
    if (next === (phone ?? "")) {
      close();
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await updateProfilePhone({ phone: next });
      if (!result.ok) {
        setError(result.error === "invalid" ? copy.phoneInvalid : copy.phoneFailed);
        return;
      }
      setPhone(result.phone);
      setNotice(result.phone === null ? copy.phoneRemoved : copy.phoneSaved);
      close();
    });
  }

  return (
    <div className="border-t border-ground-border">
      {editing ? (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save(draft);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isPending) {
              event.preventDefault();
              close();
            }
          }}
          className="flex gap-3 px-4 py-4"
        >
          <Phone size={18} strokeWidth={1.25} aria-hidden="true" className="mt-7 shrink-0 text-ground-accent" />

          <div className="min-w-0 flex-1">
            <label
              htmlFor={fieldId}
              className="mb-1.5 block text-[10px] uppercase tracking-[0.18em] text-ground-muted rtl:text-[12px] rtl:normal-case rtl:tracking-normal"
            >
              {copy.phoneLabel}
            </label>

            <input
              ref={inputRef}
              id={fieldId}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              // Digits read left to right in Arabic too; `start` keeps the
              // text against the label's edge in either direction.
              dir="ltr"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) setError(null);
              }}
              placeholder={copy.phonePlaceholder}
              maxLength={40}
              disabled={isPending}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${fieldId}-note`}
              className="field min-h-12 bg-white text-start hover:border-ground-accent/40 rtl:text-end"
            />

            <p
              id={`${fieldId}-note`}
              className={`mt-2 text-[11px] leading-relaxed rtl:text-[12px] ${error ? "text-danger" : "text-ground-muted/70"}`}
            >
              {error ?? copy.phoneHint}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
              <button
                type="submit"
                disabled={isPending}
                className="btn btn-primary btn-sm max-sm:min-h-11 max-sm:w-full"
              >
                {isPending ? copy.phoneSaving : copy.phoneSave}
              </button>

              <button type="button" disabled={isPending} onClick={close} className={GHOST_ACTION}>
                {copy.phoneCancel}
              </button>

              {phone !== null ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => save("")}
                  className={`${GHOST_ACTION} sm:ms-auto hover:text-danger`}
                >
                  {copy.phoneRemove}
                </button>
              ) : null}
            </div>
          </div>
        </form>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={open}
          aria-label={`${copy.phone}: ${phone ?? copy.phoneEmpty}. ${phone ? copy.phoneEdit : copy.phoneAdd}`}
          className="group flex min-h-14 w-full cursor-pointer items-center gap-3 bg-transparent px-4 py-3 text-start text-ground transition-colors duration-300 hover:bg-ground-bg/60"
        >
          <Phone size={18} strokeWidth={1.25} aria-hidden="true" className="shrink-0 text-ground-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px]">{copy.phone}</span>
            {phone ? (
              <span dir="ltr" className="mt-0.5 block truncate text-[11px] text-ground-muted rtl:text-end rtl:text-[12px]">
                {phone}
              </span>
            ) : (
              <span className="mt-0.5 block truncate text-[11px] text-ground-muted rtl:text-[12px]">
                {copy.phoneEmpty}
              </span>
            )}
          </span>
          <span className="shrink-0 font-heading text-[10px] uppercase tracking-[0.16em] text-ground-accent transition-colors duration-300 group-hover:text-ground rtl:text-[12px] rtl:normal-case rtl:tracking-normal">
            {phone ? copy.phoneEdit : copy.phoneAdd}
          </span>
        </button>
      )}

      <p
        role="status"
        aria-live="polite"
        className={`px-4 text-[11px] text-ground-accent transition-[opacity,max-height,padding] duration-500 ease-luxury-bezier rtl:text-[12px] ${
          notice ? "max-h-8 pb-3 opacity-100" : "max-h-0 overflow-hidden opacity-0"
        }`}
      >
        {notice}
      </p>
    </div>
  );
}
