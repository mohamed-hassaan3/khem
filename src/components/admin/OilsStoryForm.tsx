"use client";

/**
 * Content → Natural oils: the block every perfume page closes on
 * (prompts/pdp-materials-story.md). The supplier is never named — the copy
 * speaks of "a perfumery-oil house in Grasse" (owner, 2026-12-03).
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveOilsStory } from "@/src/actions/admin/story";
import { AdminButton, AdminInput, AdminNotice, AdminTextarea } from "@/src/components/admin/fields";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminOilsStory } from "@/src/services/admin/story";

type Pair = { en: keyof AdminOilsStory; ar: keyof AdminOilsStory; label: string; long?: boolean };
const HEAD: Pair[] = [
  { en: "eyebrow", ar: "eyebrow_ar", label: "Small heading" },
  { en: "title", ar: "title_ar", label: "Title" },
  { en: "body", ar: "body_ar", label: "Paragraph", long: true },
];

export default function OilsStoryForm({ initial }: { initial: AdminOilsStory }) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(initial);
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  function save() {
    startTransition(async () => {
      setResult(null);
      const outcome = await saveOilsStory(draft);
      if (outcome.ok) {
        toast(outcome.message);
        router.refresh();
      }
      setResult(outcome.ok ? null : outcome);
    });
  }

  const setPillar = (i: number, key: keyof AdminOilsStory["pillars"][number], value: string) =>
    setDraft((d) => ({ ...d, pillars: d.pillars.map((p, j) => (j === i ? { ...p, [key]: value } : p)) }));
  const setStep = (i: number, key: keyof AdminOilsStory["steps"][number], value: string) =>
    setDraft((d) => ({ ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, [key]: value } : s)) }));

  return (
    <div className="max-w-3xl space-y-10">
      {result && !result.ok ? <AdminNotice tone="error">{result.message}</AdminNotice> : null}

      <section className="space-y-4">
        {HEAD.map(({ en, ar, label, long }) => {
          const Field = long ? AdminTextarea : AdminInput;
          return (
            <div key={en} className="grid gap-3 sm:grid-cols-2">
              <Field id={en} label={label} value={String(draft[en])} onChange={(v) => setDraft({ ...draft, [en]: v })} error={errors[en]} />
              <Field id={ar} label={`${label} — Arabic`} value={String(draft[ar])} onChange={(v) => setDraft({ ...draft, [ar]: v })} error={errors[ar]} />
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <h3 className="label">Three pillars</h3>
        {draft.pillars.map((p, i) => (
          <div key={i} className="grid gap-3 border-s border-ground-border ps-4 sm:grid-cols-2">
            <AdminInput id={`p${i}t`} label="Word" value={p.title} onChange={(v) => setPillar(i, "title", v)} error={errors[`pillars.${i}.title`]} />
            <AdminInput id={`p${i}ta`} label="Word — Arabic" value={p.title_ar} onChange={(v) => setPillar(i, "title_ar", v)} />
            <AdminInput id={`p${i}x`} label="Line" value={p.text} onChange={(v) => setPillar(i, "text", v)} error={errors[`pillars.${i}.text`]} />
            <AdminInput id={`p${i}xa`} label="Line — Arabic" value={p.text_ar} onChange={(v) => setPillar(i, "text_ar", v)} />
          </div>
        ))}
      </section>

      <section className="space-y-6">
        <h3 className="label">The journey — steps in order</h3>
        {draft.steps.map((s, i) => (
          <div key={s.id} className="space-y-3 border-s border-ground-border ps-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput id={`s${i}t`} label={`Step ${i + 1} — title`} value={s.title} onChange={(v) => setStep(i, "title", v)} error={errors[`steps.${i}.title`]} />
              <AdminInput id={`s${i}ta`} label="Title — Arabic" value={s.title_ar} onChange={(v) => setStep(i, "title_ar", v)} />
              <AdminTextarea id={`s${i}b`} label="Line" rows={2} value={s.body} onChange={(v) => setStep(i, "body", v)} error={errors[`steps.${i}.body`]} />
              <AdminTextarea id={`s${i}ba`} label="Line — Arabic" rows={2} value={s.body_ar} onChange={(v) => setStep(i, "body_ar", v)} />
            </div>
            <AdminInput
              id={`s${i}img`}
              label="Photograph"
              value={s.imageUrl}
              onChange={(v) => setStep(i, "imageUrl", v)}
              hint="A hosted https image, or a site photograph such as /home/gallery/craft.jpg."
              error={errors[`steps.${i}.imageUrl`]}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput id={`s${i}alt`} label="Photograph description" value={s.imageAlt} onChange={(v) => setStep(i, "imageAlt", v)} />
              <AdminInput id={`s${i}alta`} label="Description — Arabic" value={s.imageAlt_ar} onChange={(v) => setStep(i, "imageAlt_ar", v)} />
            </div>
          </div>
        ))}
      </section>

      <AdminButton disabled={isPending} onClick={save}>
        {isPending ? "Saving…" : "Save natural oils"}
      </AdminButton>
    </div>
  );
}
