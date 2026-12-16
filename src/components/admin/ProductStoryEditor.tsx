"use client";

/**
 * Story & media — the parts of a product page that are told rather than sold
 * (prompts/pdp-materials-story.md, Stage A).
 *
 * Three materials, one per stage of the pyramid, each picked from the
 * Ingredients library (its photograph, Latin name and origin come from there)
 * with a line of this product's own; the film; the bottle cut-out the bottom
 * bar stands up. Saved on its own, like the gallery, so a story edit never
 * touches price or stock. Any part left empty simply does not appear on the
 * page.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import MediaUpload from "@/src/components/admin/MediaUpload";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";

import { saveProductStory } from "@/src/actions/admin/story";
import {
  AdminButton,
  AdminInput,
  AdminResultNotice,
  AdminSelect,
  AdminTextarea,
} from "@/src/components/admin/fields";
import VideoUrlCheck, { FILM_HINT } from "@/src/components/admin/VideoUrlCheck";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminProductStory } from "@/src/services/admin/story";

const STAGE_LABEL = { TOP: "Top note — the opening", HEART: "Heart — the body", BASE: "Base — what stays" } as const;

export default function ProductStoryEditor({
  productSlug,
  initial,
  ingredients,
  embedded = false,
}: {
  /** On the tabbed product page the page-wide Save bar saves this (Stage 8.2). */
  embedded?: boolean;
  productSlug: string;
  initial: AdminProductStory;
  ingredients: { value: string; label: string }[];
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(initial);
  const [result, setResult] = useState<AdminActionResult | null>(null);

  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const options = [{ value: "", label: "— none for this stage —" }, ...ingredients];

  function setMaterial(index: number, patch: Partial<AdminProductStory["materials"][number]>) {
    setDraft((current) => ({
      ...current,
      materials: current.materials.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  }

  /** Saves the materials, film and cut-out; true when it worked. */
  async function persist(): Promise<boolean> {
    setResult(null);
    const outcome = await saveProductStory({ slug: productSlug, ...draft });
    if (outcome.ok) {
      toast(outcome.message);
      markSaved();
      router.refresh();
    }
    setResult(outcome.ok ? null : outcome);
    return outcome.ok;
  }

  // Guarded since Stage 8.2, like every other editor on the product page.
  const { markSaved } = useUnsavedGuard({ payload: draft, save: () => persist(), pending: isPending });

  function save() {
    startTransition(async () => {
      await persist();
    });
  }

  return (
    <div className="space-y-8">
      <AdminResultNotice result={result?.ok === false ? result : null} />

      <fieldset data-tab="scent" className="space-y-6">
        <legend className="label mb-2">The materials</legend>
        <p className="field-hint -mt-1">
          One per stage. Missing an ingredient? Add it first in Content → World of KHEM → Ingredients — its photograph,
          Latin name and origin appear here automatically.
        </p>
        {draft.materials.map((row, index) => (
          <div key={row.tier} className="space-y-3 border-s border-ground-border ps-4">
            <AdminSelect
              id={`material-${row.tier}`}
              label={STAGE_LABEL[row.tier]}
              value={row.ingredientId}
              options={options}
              onChange={(value) => setMaterial(index, { ingredientId: value })}
              error={errors[`materials.${index}.ingredientId`]}
            />
            {row.ingredientId ? (
              <>
                <AdminTextarea
                  id={`material-${row.tier}-line`}
                  label="This product's line about it"
                  rows={2}
                  value={row.line}
                  onChange={(value) => setMaterial(index, { line: value })}
                  hint="One or two sentences, e.g. “The opening. Black and smoky, like the first coal lit in a temple at dawn.”"
                  error={errors[`materials.${index}.line`]}
                />
                <AdminTextarea
                  id={`material-${row.tier}-line-ar`}
                  label="Arabic"
                  rows={2}
                  value={row.line_ar}
                  onChange={(value) => setMaterial(index, { line_ar: value })}
                  error={errors[`materials.${index}.line_ar`]}
                />
              </>
            ) : null}
          </div>
        ))}
        {errors.materials ? <p className="field-error">{errors.materials}</p> : null}
      </fieldset>

      <fieldset data-tab="photos" className="space-y-3">
        <legend className="label mb-2">The film</legend>
        <AdminInput
          id="filmUrl"
          type="url"
          label="Cloudinary video link"
          value={draft.filmUrl}
          onChange={(value) => setDraft({ ...draft, filmUrl: value })}
          hint={FILM_HINT}
          error={errors.filmUrl}
        />
        <VideoUrlCheck url={draft.filmUrl} />
        {/* Stage 8.3: upload instead of pasting; the address lands in the field above. */}
        <MediaUpload
          kind="video"
          purpose="film"
          compact
          folder={`khem/products/${/^[a-z0-9-]+$/.test(productSlug) ? productSlug : "new"}`}
          onUploaded={(media) => setDraft((current) => ({ ...current, filmUrl: media.url }))}
        />
      </fieldset>

      <fieldset data-tab="photos" className="space-y-3">
        <legend className="label mb-2">Bottle cut-out (bottom bar)</legend>
        <AdminInput
          id="bottleCutoutUrl"
          type="url"
          label="Transparent PNG or WebP of the bottle alone"
          value={draft.bottleCutoutUrl}
          onChange={(value) => setDraft({ ...draft, bottleCutoutUrl: value })}
          hint="Upright, tightly cropped, no background. Left empty, the bar shows the name and price without a bottle."
          error={errors.bottleCutoutUrl}
        />
        <MediaUpload
          kind="image"
          purpose="cutout"
          compact
          folder={`khem/products/${/^[a-z0-9-]+$/.test(productSlug) ? productSlug : "new"}`}
          onUploaded={(media) => setDraft((current) => ({ ...current, bottleCutoutUrl: media.url }))}
        />
        {/^https:\/\/\S+$/.test(draft.bottleCutoutUrl.trim()) ? (
          // eslint-disable-next-line @next/next/no-img-element -- previewing an unsaved, possibly broken link
          <img
            src={draft.bottleCutoutUrl.trim()}
            alt=""
            className="h-32 w-auto rounded-sm bg-[repeating-conic-gradient(#ddd_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-2"
          />
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminInput
            id="bottleCutoutAlt"
            label="Description"
            value={draft.bottleCutoutAlt}
            onChange={(value) => setDraft({ ...draft, bottleCutoutAlt: value })}
            error={errors.bottleCutoutAlt}
          />
          <AdminInput
            id="bottleCutoutAlt_ar"
            label="Arabic"
            value={draft.bottleCutoutAlt_ar}
            onChange={(value) => setDraft({ ...draft, bottleCutoutAlt_ar: value })}
            error={errors.bottleCutoutAlt_ar}
          />
        </div>
      </fieldset>

{embedded ? null : (
      <AdminButton disabled={isPending} onClick={save}>
        {isPending ? "Saving…" : "Save story & media"}
      </AdminButton>
      )}
    </div>
  );
}
