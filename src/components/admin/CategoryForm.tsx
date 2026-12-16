"use client";

/**
 * Create or edit a category — the shelf a collection stands on.
 *
 * The twin of `<CollectionForm>`, one level up, and deliberately shorter: a
 * category has no card crop and no home-page tile, because nothing renders one.
 * What it has that a collection does not is `kind`, which is now authored here
 * and here only — every collection beneath inherits it through
 * `collection_kind_from_category()` (`supabase/sql/0045_category.sql`), so the
 * two can never contradict each other.
 *
 * The client-side checks are affordances; `schemas/admin.ts` re-validates
 * everything inside the action, which is the boundary.
 */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import AdminCard from "@/src/components/admin/AdminCard";
import MediaUpload from "@/src/components/admin/MediaUpload";

import {
  AdminButton,
  AdminInput,
  AdminResultNotice,
  AdminSelect,
  AdminTextarea,
  AdminToggle,
} from "@/src/components/admin/fields";
import { createCategory, updateCategory } from "@/src/actions/admin/catalog";
import { localizePath, type Locale } from "@/src/lib/i18n/config";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminCategory } from "@/src/schemas/db/admin";

/**
 * What each kind means for the goods beneath it.
 *
 * The labels name the *consequence* rather than the enum: an editor choosing
 * here is deciding whether these products get their own detail pages, which is
 * the only thing this field visibly does.
 */
const KIND_OPTIONS = [
  {
    value: "FRAGRANCE",
    label: "Fragrance — each product gets its own detail page",
  },
  { value: "BODY", label: "Body care — sold from the grid, ritual layout" },
  { value: "DISCOVERY", label: "Discovery — sample sets, sold from the grid" },
  { value: "GIFT", label: "Gift sets — sold from the grid" },
] as const;

/** Slug suggestion, applied only while creating and only if untouched. */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export default function CategoryForm({
  category,
  locale,
}: {
  /** `null` when creating. */
  category: AdminCategory | null;
  locale: Locale;
}) {
  const router = useRouter();
  const isEdit = category !== null;

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [description, setDescription] = useState(category?.description ?? "");
  const [bannerUrl, setBannerUrl] = useState(category?.bannerUrl ?? "");
  const [bannerAlt, setBannerAlt] = useState(category?.bannerAlt ?? "");
  // Arabic twins (Stage 8.4, prompts/admin-catalogue-redesign.md).
  const [nameAr, setNameAr] = useState(category?.name_ar ?? "");
  const [descriptionAr, setDescriptionAr] = useState(category?.description_ar ?? "");
  const [bannerAltAr, setBannerAltAr] = useState(category?.bannerAlt_ar ?? "");
  const [kind, setKind] = useState<string>(category?.kind ?? "FRAGRANCE");
  const [isEnabled, setIsEnabled] = useState(category?.isEnabled ?? true);
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));

  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const payload = {
    slug,
    name,
    description,
    bannerUrl,
    bannerAlt,
    name_ar: nameAr,
    description_ar: descriptionAr,
    bannerAlt_ar: bannerAltAr,
    kind,
    isEnabled,
    sortOrder,
  };

  const { toast } = useAdminToast();

  const { markSaved } = useUnsavedGuard({
    payload,
    save: () => persist(),
    pending: isPending,
  });

  async function persist(): Promise<boolean> {
    setResult(null);

    const outcome = isEdit
      ? await updateCategory(payload)
      : await createCategory(payload);

    if (outcome.ok) toast(outcome.message);
    setResult(outcome.ok ? null : outcome);

    if (outcome.ok && !isEdit) {
      // Straight into the edit screen for the row just made — the next thing an
      // editor does is add a collection to it, and that starts from here.
      router.push(localizePath(locale, `/admin/categories/${outcome.slug}`));
      router.refresh();
    } else if (outcome.ok) {
      router.refresh();
    }

    if (outcome.ok) markSaved();
    return outcome.ok;
  }

  function submit() {
    startTransition(async () => {
      await persist();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="max-w-3xl space-y-4"
    >
      <AdminResultNotice result={result} />

      <AdminCard title="Name" hint="What the shelf is called, in both languages, and its web address.">
      <div className="grid gap-4 md:gap-6 sm:grid-cols-2">
        <AdminInput
          id="name"
          label="Name"
          required
          value={name}
          error={fieldErrors.name}
          onChange={(value) => {
            setName(value);
            if (!slugTouched) setSlug(slugify(value));
          }}
        />

        <AdminInput
          id="slug"
          label="Slug"
          required
          value={slug}
          readOnly={isEdit}
          error={fieldErrors.slug}
          hint={
            isEdit
              ? "Fixed after creation — it is the category's URL and its id."
              : "Becomes /collections/<slug>. Lowercase, hyphens, no spaces."
          }
          onChange={(value) => {
            setSlugTouched(true);
            setSlug(value);
          }}
        />
      </div>

      <div dir="rtl">
        <AdminInput id="name_ar" label="Name — Arabic" value={nameAr} error={fieldErrors.name_ar} onChange={setNameAr} hint={missingHint(name, nameAr)} />
      </div>
      </AdminCard>

      <AdminCard title="Description" hint="Under the heading on the category page, and its search description.">

      <div className="grid gap-4 md:gap-6 sm:grid-cols-2">
        <AdminTextarea
          id="description"
          label="Description — English"
          required
          rows={4}
          value={description}
          error={fieldErrors.description}
          hint="Printed under the heading on the category page, and used as its search description."
          onChange={setDescription}
        />
        <div dir="rtl">
          <AdminTextarea id="description_ar" label="Description — Arabic" rows={4} value={descriptionAr} error={fieldErrors.description_ar} onChange={setDescriptionAr} hint={missingHint(description, descriptionAr)} />
        </div>
      </div>

      </AdminCard>

      <AdminCard title="Banner image" hint="The wide photograph at the top of the category page. Upload one, or paste its address.">

        <div className="grid gap-4 md:gap-6 sm:grid-cols-2">
          <AdminInput
            id="bannerUrl"
            label="Banner URL"
            required
            value={bannerUrl}
            error={fieldErrors.bannerUrl}
            hint="Landscape, around 1800×900. The hero at the top of the category page."
            onChange={setBannerUrl}
          />

          <AdminInput
            id="bannerAlt"
            label="Banner alt text"
            required
            value={bannerAlt}
            error={fieldErrors.bannerAlt}
            hint="Read aloud by screen readers. Describe the photograph, not the category."
            onChange={setBannerAlt}
          />
        </div>
        <div className="grid gap-4 md:gap-6 sm:grid-cols-2">
          <MediaUpload
            kind="image"
            purpose="cutout"
            compact
            folder={`khem/categories/${/^[a-z0-9-]+$/.test(slug) ? slug : "new"}`}
            onUploaded={(media) => setBannerUrl(media.url)}
          />
          <div dir="rtl">
            <AdminInput id="bannerAlt_ar" label="Banner alt text — Arabic" value={bannerAltAr} error={fieldErrors.bannerAlt_ar} onChange={setBannerAltAr} hint={missingHint(bannerAlt, bannerAltAr)} />
          </div>
        </div>
      </AdminCard>

      <AdminCard title="How it sells" hint="What kind of goods stand on this shelf, its order in the menu, and whether it is open.">
      <div className="grid gap-4 md:gap-6 sm:grid-cols-2">
        <AdminSelect
          id="kind"
          label="Kind"
          required
          value={kind}
          options={KIND_OPTIONS}
          error={fieldErrors.kind}
          hint="Decides how the goods beneath this category are sold. Changing it rewrites every collection under it."
          onChange={setKind}
        />

        <AdminInput
          id="sortOrder"
          label="Sort order"
          type="number"
          min={0}
          value={sortOrder}
          error={fieldErrors.sortOrder}
          hint="Lower sorts first. The running order is editorial, not alphabetical."
          onChange={setSortOrder}
        />
      </div>

      <AdminToggle
        id="isEnabled"
        label="Offered on the storefront"
        description="Switching a category off withdraws its page, its filter chip and its menu entries. Its collections and products keep their rows and come back exactly as they were."
        checked={isEnabled}
        onChange={setIsEnabled}
      />
      </AdminCard>

      <div className="flex gap-3">
        <AdminButton type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save category" : "Create category"}
        </AdminButton>
      </div>
    </form>
  );
}

/** "Missing" note under an empty Arabic twin whose English is written (Stage 8.4). */
function missingHint(english: string, arabic: string): string | undefined {
  return english.trim() !== "" && arabic.trim() === ""
    ? "Missing — the Arabic shop shows the English until this is written."
    : undefined;
}
