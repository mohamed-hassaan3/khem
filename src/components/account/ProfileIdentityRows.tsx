"use client";

import { useUser } from "@clerk/nextjs";
import { Camera, UserRound } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ChangeEvent } from "react";

import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * Profile's first two rows: the **photo** and the **name**, each edited where
 * it sits. (prompts/admin-newest-search-phone-auth-loading.md, follow-up)
 *
 * Clerk's own "Profile" block put the photo and both name fields behind one
 * "Update profile" button, above the email. The owner asked for the name to
 * read above the email and for the photo control to change only the photo —
 * so the two are separate rows here, written through Clerk's client SDK
 * (`user.setProfileImage`, `user.update`), which is the supported way for a
 * signed-in user to change their own record. Clerk stays the owner of both;
 * the `user.updated` webhook carries the name to `"User"` as before.
 *
 * Until Clerk has loaded, the rows show what the server already knew (name,
 * photo) and their actions wait; nothing jumps when Clerk arrives. After a
 * change, `router.refresh()` re-renders the server parts of the page (the
 * greeting at the top) with the new values.
 */

/** Clerk's own ceiling for a profile image. */
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const NOTICE_MS = 4000;
const NAME_MAX = 64;

const ROW = "border-t border-ground-border first:border-t-0";
const ACTION =
  "inline-flex min-h-11 shrink-0 cursor-pointer items-center bg-transparent px-1 font-heading text-[10px] uppercase tracking-[0.16em] text-ground-accent transition-colors duration-300 hover:text-ground disabled:cursor-default disabled:opacity-40 rtl:text-[12px] rtl:normal-case rtl:tracking-normal";
const GHOST_ACTION =
  "inline-flex min-h-11 cursor-pointer items-center bg-transparent p-0 font-heading text-[10px] uppercase tracking-[0.16em] text-ground-muted underline-offset-4 transition-colors duration-300 ease-luxury-bezier hover:text-ground-accent hover:underline disabled:cursor-default disabled:opacity-40 rtl:text-[12px] rtl:normal-case rtl:tracking-normal";

function useNotice(): [string | null, (message: string | null) => void] {
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (notice === null) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);
  return [notice, setNotice];
}

function Notice({ message, tone = "ok" }: { message: string | null; tone?: "ok" | "error" }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`px-4 text-[11px] transition-[opacity,max-height,padding] duration-500 ease-luxury-bezier rtl:text-[12px] ${
        tone === "error" ? "text-danger" : "text-ground-accent"
      } ${message ? "max-h-12 pb-3 opacity-100" : "max-h-0 overflow-hidden opacity-0"}`}
    >
      {message}
    </p>
  );
}

// ── Photo ──────────────────────────────────────────────────────────────────

export function ProfilePhotoRow({
  initialImageUrl,
  initial,
}: {
  /** A real uploaded photo, or null (Clerk's generated placeholder is not one). */
  initialImageUrl: string | null;
  /** The monogram letter shown when there is no photo. */
  initial: string;
}) {
  const copy = useDictionary().account.hub.profile;
  const { isLoaded, user } = useUser();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useNotice();
  const [error, setError] = useState<string | null>(null);

  const imageUrl = isLoaded && user ? (user.hasImage ? user.imageUrl : null) : initialImageUrl;

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so choosing the same file again still fires `change`.
    event.target.value = "";
    if (!file || !user) return;

    if (!PHOTO_TYPES.includes(file.type)) {
      setError(copy.photoWrongType);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError(copy.photoTooBig);
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        await user.setProfileImage({ file });
        setNotice(copy.photoSaved);
        router.refresh();
      } catch {
        setError(copy.photoFailed);
      }
    });
  }

  function remove() {
    if (!user) return;
    setError(null);
    startTransition(async () => {
      try {
        await user.setProfileImage({ file: null });
        setNotice(copy.photoRemoved);
        router.refresh();
      } catch {
        setError(copy.photoFailed);
      }
    });
  }

  return (
    <div className={ROW}>
      <div className="flex min-h-16 items-center gap-3 px-4 py-3">
        {/* The photo itself, or the house monogram — the same pair the header's account menu shows. */}
        <span
          aria-hidden="true"
          className={`relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-ground-border bg-ground-bg font-heading text-[15px] text-ground-accent ${
            isPending ? "opacity-60" : ""
          } transition-opacity duration-300`}
        >
          {imageUrl ? (
            <Image src={imageUrl} alt="" fill sizes="44px" className="object-cover" />
          ) : (
            initial
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-ground">{copy.photo}</span>
          <span className="mt-0.5 block truncate text-[11px] text-ground-muted rtl:text-[12px]">
            {isPending ? copy.photoUploading : copy.photoHint}
          </span>
        </span>

        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_TYPES.join(",")}
          onChange={upload}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />

        {imageUrl ? (
          <button type="button" onClick={remove} disabled={!isLoaded || isPending} className={GHOST_ACTION}>
            {copy.photoRemove}
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={!isLoaded || isPending}
          aria-label={imageUrl ? copy.photoChangeLabel : copy.photoAddLabel}
          className={`${ACTION} gap-1.5`}
        >
          <Camera size={13} strokeWidth={1.5} aria-hidden="true" />
          {imageUrl ? copy.edit : copy.add}
        </button>
      </div>

      <Notice message={error ?? notice} tone={error ? "error" : "ok"} />
    </div>
  );
}

// ── Name ───────────────────────────────────────────────────────────────────

export function ProfileNameRow({ initialFullName }: { initialFullName: string | null }) {
  const copy = useDictionary().account.hub.profile;
  const { isLoaded, user } = useUser();
  const router = useRouter();
  const firstId = useId();
  const lastId = useId();
  const firstRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useNotice();
  const [isPending, startTransition] = useTransition();

  const fullName = isLoaded && user ? user.fullName : initialFullName;

  useEffect(() => {
    if (!editing) return;
    firstRef.current?.focus();
    firstRef.current?.select();
  }, [editing]);

  function open() {
    if (!user) return;
    setFirst(user.firstName ?? "");
    setLast(user.lastName ?? "");
    setError(null);
    setNotice(null);
    setEditing(true);
  }

  function close() {
    setEditing(false);
    setError(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function save() {
    if (!user) return;
    const firstName = first.replace(/\s+/g, " ").trim();
    const lastName = last.replace(/\s+/g, " ").trim();

    if (firstName.length === 0) {
      setError(copy.nameRequired);
      firstRef.current?.focus();
      return;
    }
    if (firstName === (user.firstName ?? "") && lastName === (user.lastName ?? "")) {
      close();
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        await user.update({ firstName, lastName });
        setNotice(copy.nameSaved);
        close();
        router.refresh();
      } catch {
        setError(copy.nameFailed);
      }
    });
  }

  const fieldClass =
    "field min-h-12 bg-white hover:border-ground-accent/40";
  const labelClass =
    "mb-1.5 block text-[10px] uppercase tracking-[0.18em] text-ground-muted rtl:text-[12px] rtl:normal-case rtl:tracking-normal";

  return (
    <div className={ROW}>
      {editing ? (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isPending) {
              event.preventDefault();
              close();
            }
          }}
          className="flex gap-3 px-4 py-4"
        >
          <UserRound size={18} strokeWidth={1.25} aria-hidden="true" className="mt-7 shrink-0 text-ground-accent" />

          <div className="min-w-0 flex-1">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={firstId} className={labelClass}>
                  {copy.firstName}
                </label>
                <input
                  ref={firstRef}
                  id={firstId}
                  value={first}
                  onChange={(event) => {
                    setFirst(event.target.value);
                    if (error) setError(null);
                  }}
                  autoComplete="given-name"
                  maxLength={NAME_MAX}
                  disabled={isPending}
                  aria-invalid={error === copy.nameRequired ? true : undefined}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor={lastId} className={labelClass}>
                  {copy.lastName}
                </label>
                <input
                  id={lastId}
                  value={last}
                  onChange={(event) => setLast(event.target.value)}
                  autoComplete="family-name"
                  maxLength={NAME_MAX}
                  disabled={isPending}
                  className={fieldClass}
                />
              </div>
            </div>

            {error ? (
              <p role="alert" className="mt-2 text-[11px] leading-relaxed text-danger rtl:text-[12px]">
                {error}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
              <button
                type="submit"
                disabled={isPending}
                className="btn btn-primary btn-sm max-sm:min-h-11 max-sm:w-full"
              >
                {isPending ? copy.saving : copy.save}
              </button>
              <button type="button" disabled={isPending} onClick={close} className={GHOST_ACTION}>
                {copy.cancel}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={open}
          disabled={!isLoaded}
          aria-label={`${copy.name}: ${fullName ?? copy.nameEmpty}. ${fullName ? copy.edit : copy.add}`}
          className="group flex min-h-14 w-full cursor-pointer items-center gap-3 bg-transparent px-4 py-3 text-start text-ground transition-colors duration-300 hover:bg-ground-bg/60 disabled:cursor-default"
        >
          <UserRound size={18} strokeWidth={1.25} aria-hidden="true" className="shrink-0 text-ground-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px]">{copy.name}</span>
            <span className="mt-0.5 block truncate text-[11px] text-ground-muted rtl:text-[12px]">
              <bdi>{fullName ?? copy.nameEmpty}</bdi>
            </span>
          </span>
          <span className="shrink-0 font-heading text-[10px] uppercase tracking-[0.16em] text-ground-accent transition-colors duration-300 group-hover:text-ground rtl:text-[12px] rtl:normal-case rtl:tracking-normal">
            {fullName ? copy.edit : copy.add}
          </span>
        </button>
      )}

      <Notice message={notice} />
    </div>
  );
}
