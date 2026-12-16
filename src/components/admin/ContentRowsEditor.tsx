"use client";

/**
 * One editor for every flat content table — Stage 9.1 layout
 * (prompts/admin-website-redesign.md).
 *
 * The heritage timeline, the craft pillars, the brand values, the mission
 * statements, the craft stats, the testimonials — tables in
 * `supabase/sql/0002_content.sql` that share one shape: a hand-typed id, a few
 * text columns, most with an Arabic twin, and a `sortOrder`. The fields are
 * data: a caller passes a {@link RowField} list and the three Server Actions
 * that write the table. Those actions, and what they receive, are unchanged.
 *
 * ## What changed in 9.1
 *
 *  - **A list, not a wall.** Each row is one line — its lead (a year, a
 *    label), its title, the start of its text, and whether its Arabic is
 *    complete. Edit opens it in place; a row holding an error opens itself.
 *  - **English beside Arabic.** Each field sits next to its `_ar` twin.
 *  - **Order by moving, not typing.** Up/down change the row's place; the
 *    position becomes its `sortOrder` when the page is saved. Only rows whose
 *    number actually changes become unsaved.
 *  - **One save.** Inside a {@link SaveAllFrame} the rows have no Save button
 *    of their own; the page's "Save all changes" saves every changed row
 *    through the unsaved-changes provider. Outside one (the home page's
 *    pillars) each open row keeps its own Save.
 *
 * Remove still acts at once, behind a confirm, because a deletion is not an
 * edit a Discard could take back.
 */

import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { AdminButton, AdminInput, AdminResultNotice, AdminTextarea, AdminToggle } from "@/src/components/admin/fields";
import { needsArabic } from "@/src/lib/admin/arabic-gap";
import { useInSaveAllFrame } from "@/src/components/admin/SaveAllFrame";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";

/**
 * A value as it arrives from a row. `boolean` is for the toggle columns
 * (`"CraftQuote"."isPublished"`, testimonials); everything is held as a string
 * in the editor, and `schemas/content.ts` parses "true"/"false" explicitly.
 */
export type RowValue = string | number | boolean | null;

export interface RowField {
  /** Column name — also the key in the payload and in `fieldErrors`. */
  name: string;
  label: string;
  kind?: "text" | "textarea" | "toggle";
  hint?: string;
  /** The Arabic twin of the field named without `_ar`. */
  isTranslation?: boolean;
}

export type ContentRow = Record<string, RowValue>;

type SaveAction = (input: unknown) => Promise<AdminActionResult>;

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

function stringify(value: RowValue | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

/** Fields paired as [English, Arabic twin?], in the caller's order. */
function pairFields(fields: readonly RowField[]): { main: RowField; twin: RowField | null }[] {
  const byName = new Map(fields.map((field) => [field.name, field]));
  return fields
    .filter((field) => !field.isTranslation)
    .map((field) => ({ main: field, twin: byName.get(`${field.name}_ar`) ?? null }));
}

function RowItem({
  row,
  fields,
  isNew,
  headingField,
  leadField,
  summaryField,
  entityLabel,
  sortOrder,
  index,
  count,
  onMove,
  onCreate,
  onUpdate,
  onDelete,
  onDone,
}: {
  row: ContentRow;
  fields: readonly RowField[];
  isNew: boolean;
  headingField: string;
  leadField?: string;
  summaryField?: string;
  entityLabel: string;
  /** Where the list has put this row; saved as its `sortOrder`. */
  sortOrder: number;
  index: number;
  count: number;
  onMove: (direction: -1 | 1) => void;
  onCreate: SaveAction;
  onUpdate: SaveAction;
  onDelete: SaveAction;
  onDone: () => void;
}) {
  const router = useRouter();
  const inFrame = useInSaveAllFrame();
  const { toast } = useAdminToast();
  const draftUid = useId();

  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = { id: stringify(row.id) };
    for (const field of fields) {
      const value = row[field.name];
      initial[field.name] = field.kind === "toggle" && (value === null || value === undefined || value === "") ? "true" : stringify(value);
    }
    return initial;
  });
  const [idTouched, setIdTouched] = useState(!isNew);
  const [open, setOpen] = useState(isNew);
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [armed, setArmed] = useState(false);
  const [isPending, startTransition] = useTransition();

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const payload = { ...values, sortOrder: String(sortOrder) };

  function set(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  /** Id suggestion while creating, from whichever field titles the row. */
  function setHeading(value: string) {
    set(headingField, value);
    if (!idTouched) {
      set(
        "id",
        value
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 64),
      );
    }
  }

  const { isDirty, markSaved } = useUnsavedGuard({ payload, save: () => persist(), pending: isPending });

  /** Saves and reports whether it worked. Awaited by the page's save bar and the leave dialog. */
  async function persist(): Promise<boolean> {
    setResult(null);
    const outcome = isNew ? await onCreate(payload) : await onUpdate(payload);
    if (outcome.ok) {
      toast(outcome.message);
      markSaved();
      router.refresh();
      if (isNew) onDone();
    } else {
      setResult(outcome);
      setOpen(true);
    }
    return outcome.ok;
  }

  function remove() {
    startTransition(async () => {
      const outcome = await onDelete({ id: values.id });
      if (outcome.ok) {
        toast(outcome.message);
        router.refresh();
        return;
      }
      setArmed(false);
      setResult(outcome);
    });
  }

  const pairs = pairFields(fields);
  const arabicMissing = pairs.filter(
    // Figures, emails and links read the same in both scripts — see needsArabic().
    ({ main, twin }) => twin && needsArabic(values[main.name]) && !values[twin.name]?.trim(),
  ).length;
  const hasArabic = pairs.some(({ twin }) => twin);
  const toggle = fields.find((field) => field.kind === "toggle");
  const hidden = toggle ? values[toggle.name] !== "true" : false;

  const summaryName = summaryField ?? fields.find((field) => field.kind === "textarea" && !field.isTranslation)?.name;
  const lead = leadField ? values[leadField] : "";
  const title = values[headingField] || values.id || `New ${entityLabel}`;
  const summary = summaryName ? values[summaryName] : "";
  const rowId = isNew ? `new-${draftUid.replace(/[^a-zA-Z0-9]/g, "")}` : values.id;

  function renderField(field: RowField, arabic: boolean) {
    if (field.kind === "toggle") {
      return (
        <AdminToggle
          key={field.name}
          id={`${field.name}-${rowId}`}
          label={field.label}
          description={field.hint}
          checked={values[field.name] === "true"}
          onChange={(next) => set(field.name, next ? "true" : "false")}
        />
      );
    }
    const Component = field.kind === "textarea" ? AdminTextarea : AdminInput;
    return (
      <Component
        key={field.name}
        id={`${field.name}-${rowId}`}
        label={field.label}
        value={values[field.name] ?? ""}
        onChange={(next: string) => (field.name === headingField ? setHeading(next) : set(field.name, next))}
        error={fieldErrors[field.name]}
        hint={field.hint}
        dir={arabic ? "rtl" : undefined}
      />
    );
  }

  return (
    <li className={`border-b border-ground-border last:border-b-0 ${open ? "bg-stone/50" : ""}`}>
      <div className="flex items-center gap-2 px-2 py-2.5 sm:gap-3 sm:px-3">
        <span className="flex shrink-0 flex-col">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0 || isNew}
            aria-label={`Move ${title} up`}
            className="grid h-6 w-7 cursor-pointer place-items-center rounded text-ground-muted transition-colors hover:text-ground disabled:cursor-default disabled:opacity-25"
          >
            <ArrowUp size={13} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === count - 1 || isNew}
            aria-label={`Move ${title} down`}
            className="grid h-6 w-7 cursor-pointer place-items-center rounded text-ground-muted transition-colors hover:text-ground disabled:cursor-default disabled:opacity-25"
          >
            <ArrowDown size={13} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </span>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-0.5 text-start sm:flex-row sm:items-baseline sm:gap-3"
        >
          {lead ? (
            <span className="shrink-0 truncate font-heading text-[11px] tracking-[0.06em] text-ground-accent sm:w-20 sm:text-[12px]">{lead}</span>
          ) : null}
          <span className="w-full min-w-0">
            <span className="block truncate text-[14px] text-ground">{title}</span>
            {summary ? <span className="block truncate text-[12px] text-ground-muted">{summary}</span> : null}
          </span>
        </button>

        <span className="hidden shrink-0 flex-wrap justify-end gap-1.5 sm:flex">
          {isDirty ? <span className={`${CHIP} border-gold/50 text-ground-accent`}>Changed</span> : null}
          {hidden ? <span className={`${CHIP} border-ground-border text-ground-muted`}>Hidden</span> : null}
          {hasArabic ? (
            arabicMissing === 0 ? (
              <span className={`${CHIP} border-success/40 text-success`}>EN + AR</span>
            ) : (
              <span className={`${CHIP} border-warning/40 text-warning`}>Arabic: {arabicMissing} missing</span>
            )
          ) : null}
        </span>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={`h-8 shrink-0 cursor-pointer rounded-lg border px-3 text-[12px] transition-colors duration-300 ${
            open ? "border-ground bg-ground text-ground-bg" : "border-ground-border text-ground hover:border-gold/40"
          }`}
        >
          {open ? "Close" : "Edit"}
        </button>
      </div>

      {open ? (
        <div className="space-y-4 px-3 pb-5 pt-1 sm:ps-12 sm:pe-4">
          <AdminResultNotice result={result} />

          {pairs.map(({ main, twin }) =>
            twin ? (
              <div key={main.name} className="grid gap-4 sm:grid-cols-2">
                {renderField(main, false)}
                {renderField(twin, true)}
              </div>
            ) : (
              <div key={main.name}>{renderField(main, false)}</div>
            ),
          )}

          {isNew ? (
            <AdminInput
              id={`id-${rowId}`}
              label="Address name"
              value={values.id}
              onChange={(next) => {
                setIdTouched(true);
                set("id", next);
              }}
              error={fieldErrors.id}
              hint="Made from the title. Permanent once saved — you never need to change it."
            />
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!inFrame ? (
              <AdminButton
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await persist();
                  })
                }
              >
                {isPending ? "Saving" : isNew ? `Add ${entityLabel}` : "Save"}
              </AdminButton>
            ) : null}
            {isNew ? (
              <AdminButton variant="ghost" disabled={isPending} onClick={onDone}>
                Cancel
              </AdminButton>
            ) : (
              <AdminButton
                variant={armed ? "danger" : "ghost"}
                disabled={isPending}
                onClick={() => (armed ? remove() : setArmed(true))}
              >
                {armed ? `Remove now — this can't be undone` : `Remove ${entityLabel}`}
              </AdminButton>
            )}
            {armed ? (
              <button type="button" onClick={() => setArmed(false)} className="cursor-pointer text-[12px] text-ground-muted underline underline-offset-4">
                Keep it
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function ContentRowsEditor({
  rows,
  fields,
  headingField,
  leadField,
  summaryField,
  entityLabel,
  emptyMessage,
  onCreate,
  onUpdate,
  onDelete,
}: {
  rows: readonly ContentRow[];
  fields: readonly RowField[];
  /** Which field titles the row and seeds the id while creating. */
  headingField: string;
  /** Shown in gold before the title — a year, a label. */
  leadField?: string;
  /** The grey line under the title; defaults to the first English textarea. */
  summaryField?: string;
  /** Singular, lowercase — "timeline entry". Used in button labels. */
  entityLabel: string;
  emptyMessage: string;
  onCreate: SaveAction;
  onUpdate: SaveAction;
  onDelete: SaveAction;
}) {
  const [order, setOrder] = useState<string[]>(() => rows.map((row) => stringify(row.id)));
  const [drafts, setDrafts] = useState<number[]>([]);
  const [nextDraft, setNextDraft] = useState(1);

  // Rows added or removed on the server (after a save, router.refresh()) join
  // or leave the order without disturbing moves not yet saved.
  const known = new Set(rows.map((row) => stringify(row.id)));
  const ordered = [
    ...order.filter((id) => known.has(id)),
    ...rows.map((row) => stringify(row.id)).filter((id) => !order.includes(id)),
  ];
  const byId = new Map(rows.map((row) => [stringify(row.id), row]));
  const moved = ordered.some((id, index) => id !== stringify(rows[index]?.id));

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  }

  const blank: ContentRow = { id: "" };
  for (const field of fields) blank[field.name] = field.kind === "toggle" ? "true" : "";

  const maxSort = rows.reduce((max, row) => Math.max(max, Number(row.sortOrder) || 0), 0);

  return (
    <div className="space-y-3">
      {ordered.length === 0 && drafts.length === 0 ? (
        <p className="rounded-xl border border-ground-border px-5 py-10 text-center text-[13px] leading-relaxed text-ground-muted">
          {emptyMessage}
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-ground-border bg-ivory/40">
          {ordered.map((id, index) => {
            const row = byId.get(id);
            if (!row) return null;
            const stored = Number(row.sortOrder) || 0;
            return (
              <RowItem
                key={id}
                row={row}
                fields={fields}
                isNew={false}
                headingField={headingField}
                leadField={leadField}
                summaryField={summaryField}
                entityLabel={entityLabel}
                // Untouched order keeps each stored number; once anything moves,
                // position is the order, so only rows whose number changes save.
                sortOrder={moved ? index : stored}
                index={index}
                count={ordered.length}
                onMove={(direction) => move(index, direction)}
                onCreate={onCreate}
                onUpdate={onUpdate}
                onDelete={onDelete}
                onDone={() => undefined}
              />
            );
          })}
          {drafts.map((draft, draftIndex) => (
            <RowItem
              key={`draft-${draft}`}
              row={blank}
              fields={fields}
              isNew
              headingField={headingField}
              leadField={leadField}
              summaryField={summaryField}
              entityLabel={entityLabel}
              sortOrder={(moved ? ordered.length - 1 : maxSort) + 1 + draftIndex}
              index={ordered.length + draftIndex}
              count={ordered.length + drafts.length}
              onMove={() => undefined}
              onCreate={onCreate}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onDone={() => setDrafts((current) => current.filter((value) => value !== draft))}
            />
          ))}
        </ul>
      )}

      <AdminButton
        variant="ghost"
        onClick={() => {
          setDrafts((current) => [...current, nextDraft]);
          setNextDraft((value) => value + 1);
        }}
      >
        <Plus size={13} strokeWidth={1.25} />
        Add {entityLabel}
      </AdminButton>
    </div>
  );
}
