"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { updateSectionCopy } from "@/src/actions/admin/landing";
import {
  AdminInput,
  AdminNotice,
  AdminTextarea,
} from "@/src/components/admin/fields";
import {
  COPY_FIELD_LABELS,
  EDITORIAL_ONLY,
  FIELD_HINTS,
  MULTILINE_FIELDS,
  type CopyDefaults,
} from "@/src/components/admin/home/copy-config";
import { PRIMARY_BUTTON } from "@/src/components/admin/home/ui";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import type {
  CopyTextField,
  LandingSectionKey,
  SectionCopy,
} from "@/src/lib/landing-sections";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";

type CopyValues = Record<string, string>;

/** A one-line input or a three-row text area, with the same props. */
function TextField({
  multiline,
  ...props
}: {
  multiline: boolean;
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  dir?: "ltr" | "rtl";
}) {
  return multiline ? <AdminTextarea {...props} rows={3} /> : <AdminInput {...props} />;
}

/** The stored copy as the form's editable strings — every field present. */
export function toCopyValues(copy: SectionCopy): CopyValues {
  const values: CopyValues = {};
  for (const [key, value] of Object.entries(copy)) values[key] = value ?? "";
  return values;
}

/**
 * The wording fields of one section, English beside Arabic.
 *
 * Controlled, so the first-screen form can save them with its own button;
 * `SectionCopyForm` below wraps it with a save of its own for every other
 * section. The house wording is the placeholder — an empty field *is* the
 * default, and the hint under the group says so once.
 */
export function CopyFieldGrid({
  sectionKey,
  fields,
  values,
  onChange,
  defaults,
  errors,
  languages = "both",
  withImage = false,
}: {
  sectionKey: LandingSectionKey;
  fields: readonly CopyTextField[];
  values: CopyValues;
  onChange: (field: string, value: string) => void;
  defaults: CopyDefaults;
  errors: Record<string, string>;
  /** `ar` for New Arrival, whose English lives in its own form. */
  languages?: "both" | "ar";
  /**
   * The section's photograph — one address for both languages
   * (`settings.copy.imageUrl`). `"story"` is the Heritage photo both styles
   * print; `"backdrop"` is the full-screen photo only the Gallery style prints.
   */
  withImage?: false | "story" | "backdrop";
}) {
  const editorialOnly = EDITORIAL_ONLY[sectionKey] ?? [];
  const hints = FIELD_HINTS[sectionKey] ?? {};

  return (
    <div className="space-y-5">
      {withImage ? (
        <AdminInput
          id={`${sectionKey}-imageUrl`}
          type="url"
          label={withImage === "backdrop" ? "Backdrop photo" : "Photo address"}
          value={values.imageUrl ?? ""}
          onChange={(value) => onChange("imageUrl", value)}
          error={errors["copy.imageUrl"]}
          placeholder="https://res.cloudinary.com/…"
          hint={
            withImage === "backdrop"
              ? "Gallery style only: the full-screen photograph behind this section. Leave empty to keep the house photo. Cloudinary or Unsplash only."
              : "Leave empty to keep the current photo. Cloudinary or Unsplash only. In the Gallery style it is also the section's full-screen backdrop."
          }
        />
      ) : null}

      {fields.map((field) => {
        const multiline = MULTILINE_FIELDS.has(field);
        const label = COPY_FIELD_LABELS[field];
        const fallback = defaults[field];
        const hint = [
          hints[field],
          editorialOnly.includes(field) ? "Shown in the Gallery style only." : null,
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div
            key={field}
            className={languages === "both" ? "grid gap-4 sm:grid-cols-2" : ""}
          >
            {languages === "both" ? (
              <TextField
                multiline={multiline}
                id={`${sectionKey}-${field}`}
                label={label}
                value={values[field] ?? ""}
                onChange={(value) => onChange(field, value)}
                placeholder={fallback?.en}
                error={errors[`copy.${field}`]}
                hint={hint || undefined}
              />
            ) : null}
            <TextField
              multiline={multiline}
              id={`${sectionKey}-${field}_ar`}
              label={`${label} — Arabic`}
              value={values[`${field}_ar`] ?? ""}
              onChange={(value) => onChange(`${field}_ar`, value)}
              placeholder={fallback?.ar}
              error={errors[`copy.${field}_ar`]}
              hint={languages === "ar" ? hint || undefined : undefined}
              dir="rtl"
            />
          </div>
        );
      })}
    </div>
  );
}

/**
 * One section's wording with its own Save — what opens under "Edit" in the
 * Sections list.
 */
export default function SectionCopyForm({
  sectionKey,
  fields,
  copy,
  defaults,
  languages = "both",
  withImage = false,
  saveLabel = "Save wording",
  note,
}: {
  sectionKey: LandingSectionKey;
  fields: readonly CopyTextField[];
  copy: SectionCopy;
  defaults: CopyDefaults;
  languages?: "both" | "ar";
  withImage?: false | "story" | "backdrop";
  saveLabel?: string;
  /** A line above the fields, e.g. what the Arabic fields are for. */
  note?: string;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [values, setValues] = useState<CopyValues>(() => toCopyValues(copy));
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const payload = { key: sectionKey, copy: values };

  async function persist(): Promise<boolean> {
    setResult(null);
    const outcome = await updateSectionCopy(payload);
    if (outcome.ok) {
      toast(outcome.message);
      markSaved();
      router.refresh();
    } else {
      setResult(outcome);
    }
    return outcome.ok;
  }

  const { markSaved } = useUnsavedGuard({
    payload,
    save: () => persist(),
    pending: isPending,
  });

  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await persist();
        });
      }}
      className="space-y-5"
    >
      {result && !result.ok ? (
        <AdminNotice tone="error">{result.message}</AdminNotice>
      ) : null}
      {note ? (
        <p className="text-[12px] leading-relaxed text-ground-muted">{note}</p>
      ) : null}

      <CopyFieldGrid
        sectionKey={sectionKey}
        fields={fields}
        values={values}
        onChange={(field, value) =>
          setValues((current) => ({ ...current, [field]: value }))
        }
        defaults={defaults}
        errors={errors}
        languages={languages}
        withImage={withImage}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ground-border pt-4">
        <p className="text-[12px] text-ground-muted">
          Empty fields keep the grey wording shown inside them.
        </p>
        <button type="submit" disabled={isPending} className={PRIMARY_BUTTON}>
          {isPending ? "Saving…" : saveLabel}
        </button>
      </div>
    </form>
  );
}
