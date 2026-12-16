"use client";

/**
 * The product gallery.
 *
 * Edited as a whole and submitted as a whole — see `saveProductImages` in
 * `actions/admin/catalog.ts` for why. The two invariants that matter are made
 * structural here rather than left to the editor's discipline:
 *
 * - **Exactly one primary.** Choosing a primary is a radio, not a checkbox, so
 *   two can never be selected. The database's partial unique index is the
 *   backstop, not the user interface.
 * - **Order is position.** Rows move with the arrows and `sortOrder` is
 *   assigned from the final array on the server, so what the list shows is what
 *   the gallery becomes.
 *
 * A thumbnail is rendered with a plain `<img>`, deliberately: `next/image`
 * throws on an unconfigured host, and this is the one screen whose job includes
 * showing an editor that the URL they pasted does not work. The schema still
 * refuses to save such a URL.
 */

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import MediaUpload from "@/src/components/admin/MediaUpload";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useRouter } from "next/navigation";

import { saveProductImages } from "@/src/actions/admin/catalog";
import {
  AdminButton,
  AdminResultNotice,
  ERROR_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from "@/src/components/admin/fields";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminProductImage } from "@/src/schemas/db/admin";

export interface ProductImageDraftRow {
  /** `null` for a row added in this session; the server mints an id. */
  id: string | null;
  url: string;
  alt: string;
  isPrimary: boolean;
}

function toRows(images: readonly AdminProductImage[]): ProductImageDraftRow[] {
  return images.map((image) => ({
    id: image.id,
    url: image.url,
    alt: image.alt,
    isPrimary: image.isPrimary,
  }));
}

export default function ProductImageEditor({
  productSlug,
  images,
  draft = false,
  onChange,
  validationErrors,
  validationMessage,
  embedded = false,
  productName = "",
}: {
  /** Prefills the description of an uploaded photo (Stage 8.3). */
  productName?: string;
  /** On the tabbed product page the page-wide Save bar saves the gallery (Stage 8.2). */
  embedded?: boolean;
  productSlug?: string;
  images: readonly AdminProductImage[];
  draft?: boolean;
  onChange?: (rows: ProductImageDraftRow[]) => void;
  validationErrors?: Record<string, string>;
  validationMessage?: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<ProductImageDraftRow[]>(toRows(images));
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  // Size/shape notes from an upload, by address (Stage 8.3). Never block a save.
  const [notes, setNotes] = useState<Record<string, string[]>>({});

  // Draft rows belong to the parent create form and participate in its dirty
  // guard. The edit page omits this callback and keeps its existing behavior.
  useEffect(() => {
    if (draft) onChange?.(rows);
  }, [draft, onChange, rows]);

  function update(index: number, patch: Partial<ProductImageDraftRow>) {
    setRows((current) =>
      current.map((row, at) => (at === index ? { ...row, ...patch } : row)),
    );
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;

    setRows((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function setPrimary(index: number) {
    setRows((current) =>
      current.map((row, at) => ({ ...row, isPrimary: at === index })),
    );
  }

  /** Saves the gallery; true when it worked. The Save bar and the leave dialog call this. */
  async function persist(): Promise<boolean> {
    setResult(null);
    if (draft || !productSlug) return true;
    const outcome = await saveProductImages({ productSlug, images: rows });
    setResult(outcome);
    if (outcome.ok) {
      markSaved();
      router.refresh();
    }
    return outcome.ok;
  }

  // Until Stage 8.2 a reordered gallery could be left without a word; it now
  // guards like every other editor. A draft gallery is guarded by its parent.
  const { markSaved } = useUnsavedGuard({
    payload: draft ? [] : rows,
    save: () => persist(),
    pending: isPending,
  });

  function submit() {
    startTransition(async () => {
      await persist();
    });
  }

  return (
    <div className="space-y-4">
      <AdminResultNotice result={result} />
      {validationMessage ? (
        <p className={ERROR_CLASS} role="alert">
          {validationMessage}
        </p>
      ) : null}

      {/*
        Upload (Stage 8.3): files go straight to Cloudinary and arrive here as
        rows, exactly as a pasted address did — reorder, choose the primary
        photo and save as before. Pasting an address still works below.
      */}
      <MediaUpload
        kind="image"
        purpose="gallery"
        multiple
        folder={`khem/products/${productSlug && /^[a-z0-9-]+$/.test(productSlug) ? productSlug : "new"}`}
        onUploaded={(media) => {
          setRows((current) => [
            ...current,
            {
              id: null,
              url: media.url,
              alt: productName.trim() ? `${productName.trim()} — photo ${current.length + 1}` : "",
              isPrimary: current.length === 0,
            },
          ]);
          if (media.warnings.length > 0) setNotes((current) => ({ ...current, [media.url]: media.warnings }));
        }}
      />

      {rows.length === 0 ? (
        <p className="border border-ground-border px-6 py-10 text-center text-[12px] tracking-wide text-ground-muted">
          No photographs yet. The grid will show a placeholder until one is added.
        </p>
      ) : null}

      {/*
        Stage 8.6: photos as a grid of cards — the picture first, then its
        description, with order, primary and remove on one row. The address is
        tucked under "Address" (uploads fill it in); an error opens it.
      */}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row, index) => {
          const urlError =
            validationErrors?.[`images.${index}.url`] ?? fieldErrors[`images.${index}.url`];
          const altError =
            validationErrors?.[`images.${index}.alt`] ?? fieldErrors[`images.${index}.alt`];
          const control =
            "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-ground-border bg-ground-bg/60 text-ground-muted transition-colors duration-300 hover:border-gold/40 hover:text-ground-accent disabled:cursor-default disabled:opacity-25";

          return (
            <li key={row.id ?? `new-${index}`} className={`overflow-hidden rounded-xl border bg-ground-bg/50 ${row.isPrimary ? "border-gold/60" : "border-ground-border"}`}>
              <div className="relative aspect-[4/5] bg-stone">
                {row.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- previewing a possibly unsaved link
                  <img src={row.url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center px-4 text-center text-[12px] text-ground-muted">Paste an address below</span>
                )}
                <span className="absolute start-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] text-white">
                  {row.isPrimary ? "Primary · on every card" : `Photo ${index + 1}`}
                </span>
              </div>

              <div className="space-y-2.5 p-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor={`image-alt-${index}`}>
                    Description
                  </label>
                  <input
                    id={`image-alt-${index}`}
                    value={row.alt}
                    placeholder="What the photo shows"
                    onChange={(event) => update(index, { alt: event.target.value })}
                    aria-invalid={altError ? true : undefined}
                    aria-describedby={altError ? `image-alt-error-${index}` : undefined}
                    className={FIELD_CLASS}
                  />
                  {altError ? (
                    <p id={`image-alt-error-${index}`} className={ERROR_CLASS} role="alert">
                      {altError}
                    </p>
                  ) : null}
                </div>

                <details open={Boolean(urlError) || row.url === ""} className="text-[12px]">
                  <summary className="cursor-pointer text-ground-muted">Address</summary>
                  <input
                    id={`image-url-${index}`}
                    aria-label="Image address"
                    value={row.url}
                    onChange={(event) => update(index, { url: event.target.value })}
                    aria-invalid={urlError ? true : undefined}
                    aria-describedby={urlError ? `image-url-error-${index}` : undefined}
                    className={`${FIELD_CLASS} mt-1.5`}
                  />
                  {urlError ? (
                    <p id={`image-url-error-${index}`} className={ERROR_CLASS} role="alert">
                      {urlError}
                    </p>
                  ) : null}
                  {(notes[row.url] ?? []).map((note) => (
                    <p key={note} className="mt-1 text-[11px] text-warning">
                      {note}
                    </p>
                  ))}
                </details>

                <div className="flex items-center gap-1.5">
                  <label className="me-auto flex cursor-pointer items-center gap-1.5 text-[12px] text-ground-muted">
                    <input
                      type="radio"
                      name="primary-image"
                      checked={row.isPrimary}
                      onChange={() => setPrimary(index)}
                      className="accent-[color:var(--color-gold)]"
                    />
                    Primary
                  </label>
                  <button type="button" aria-label="Move earlier" title="Move earlier" disabled={index === 0} onClick={() => move(index, -1)} className={control}>
                    <ArrowUp size={13} strokeWidth={1.5} className="-rotate-90 rtl:rotate-90" />
                  </button>
                  <button type="button" aria-label="Move later" title="Move later" disabled={index === rows.length - 1} onClick={() => move(index, 1)} className={control}>
                    <ArrowDown size={13} strokeWidth={1.5} className="-rotate-90 rtl:rotate-90" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove photo"
                    title="Remove photo"
                    onClick={() =>
                      setRows((current) => {
                        const next = current.filter((_, at) => at !== index);
                        if (draft && next.length > 0 && !next.some((item) => item.isPrimary)) {
                          next[0] = { ...next[0], isPrimary: true };
                        }
                        return next;
                      })
                    }
                    className={`${control} hover:border-danger/50 hover:text-danger`}
                  >
                    <X size={13} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-3 border-t border-ground-border pt-6">
        <AdminButton
          variant="ghost"
          onClick={() =>
            setRows((current) => [
              ...current,
              { id: null, url: "", alt: "", isPrimary: current.length === 0 },
            ])
          }
        >
          <Plus size={13} strokeWidth={1.25} />
          Add image
        </AdminButton>

        {!draft && !embedded ? (
          <AdminButton onClick={submit} disabled={isPending}>
            {isPending ? "Saving…" : "Save gallery"}
          </AdminButton>
        ) : null}
      </div>
    </div>
  );
}
