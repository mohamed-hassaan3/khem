"use client";

/**
 * The Nav and the Footer, edited as a tree.
 *
 * Three columns, in the order the header prints them, each a list of entries
 * that can be reordered, switched off, reworded or removed. A row inside a
 * disclosure is drawn indented under it — one level, which is all the renderer
 * and the database allow.
 *
 * ## No URL field
 *
 * Adding an entry means *choosing* a category, a collection, or one of the
 * pages KHEM ships. There is nowhere here to type an address, which is why a
 * menu entry cannot 404 and cannot be pointed off-site. See
 * `src/actions/admin/navigation.ts`.
 *
 * ## Blank label means "the target's own name"
 *
 * And that is the setting that makes this work in both languages: a collection
 * row carries `name` and `name_ar`, so an entry with no override is translated
 * the moment the collection is. An override is English-only, so it is offered
 * as a deliberate act rather than as the default.
 */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import {
  createNavLink,
  deleteNavLink,
  moveNavLink,
  updateNavLink,
} from "@/src/actions/admin/navigation";
import {
  AdminButton,
  AdminInput,
  AdminResultNotice,
  AdminSelect,
  AdminToggle,
} from "@/src/components/admin/fields";
import AdminCard from "@/src/components/admin/AdminCard";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminNavLink } from "@/src/schemas/db/admin";

export type NavColumnValue = "COLLECTIONS" | "QUICK_ACCESS" | "WORLD";
export type NavTargetValue = "CATEGORY" | "COLLECTION" | "PAGE" | "GROUP";

export interface NavTargetOptions {
  categories: readonly { value: string; label: string }[];
  collections: readonly { value: string; label: string }[];
  pages: readonly { value: string; label: string }[];
  groups: readonly { value: string; label: string }[];
  /**
   * The collections standing under each category, in catalogue order.
   *
   * Shown, not editable: an entry pointing at a category prints these on the
   * storefront by itself, so the screen has to say so — otherwise the ranges
   * look missing from the menu and somebody adds them again by hand.
   */
  collectionsByCategory: Readonly<
    Record<string, readonly { slug: string; name: string }[]>
  >;
}

/** The columns, in the order the header prints them. */
const COLUMNS: readonly { value: NavColumnValue; title: string; hint: string }[] = [
  {
    value: "COLLECTIONS",
    title: "Our Collections",
    hint: "The shelves and their ranges. A shelf shows its own collections beneath it, so a new collection needs nothing here.",
  },
  {
    value: "QUICK_ACCESS",
    title: "Quick Access",
    hint: "Short ways in — what a returning visitor reaches for.",
  },
  {
    value: "WORLD",
    title: "The World of KHEM",
    hint: "The story pages.",
  },
];

const TARGET_OPTIONS: readonly { value: NavTargetValue; label: string }[] = [
  { value: "CATEGORY", label: "A shelf (category)" },
  { value: "COLLECTION", label: "A collection" },
  { value: "PAGE", label: "A page of the site" },
  { value: "GROUP", label: "A heading with links beneath it" },
];

interface DraftState {
  columnKey: NavColumnValue;
  parentId: string | null;
  targetType: NavTargetValue;
  categorySlug: string;
  collectionSlug: string;
  pageKey: string;
  groupKey: string;
  label: string;
  label_ar: string;
  desc: string;
  desc_ar: string;
  showInNav: boolean;
  showInFooter: boolean;
  isEnabled: boolean;
  sortOrder: number;
}

function draftFrom(link: AdminNavLink): DraftState {
  return {
    columnKey: link.column_key,
    parentId: link.parentId,
    targetType: link.targetType,
    categorySlug: link.categorySlug ?? "",
    collectionSlug: link.collectionSlug ?? "",
    pageKey: link.pageKey ?? "",
    groupKey: link.groupKey ?? "",
    label: link.label ?? "",
    label_ar: link.label_ar ?? "",
    desc: link.desc ?? "",
    desc_ar: link.desc_ar ?? "",
    showInNav: link.showInNav,
    showInFooter: link.showInFooter,
    isEnabled: link.isEnabled,
    sortOrder: link.sortOrder,
  };
}

function emptyDraft(columnKey: NavColumnValue, parentId: string | null, sortOrder: number): DraftState {
  return {
    columnKey,
    parentId,
    targetType: parentId === null && columnKey === "COLLECTIONS" ? "CATEGORY" : "PAGE",
    categorySlug: "",
    collectionSlug: "",
    pageKey: "",
    groupKey: "",
    label: "",
    label_ar: "",
    desc: "",
    desc_ar: "",
    showInNav: true,
    showInFooter: true,
    isEnabled: true,
    sortOrder,
  };
}

/** The payload both actions take — empty strings normalised to null. */
function toPayload(draft: DraftState) {
  const blank = (value: string) => (value.trim().length === 0 ? null : value.trim());

  return {
    columnKey: draft.columnKey,
    parentId: draft.parentId,
    targetType: draft.targetType,
    categorySlug: blank(draft.categorySlug),
    collectionSlug: blank(draft.collectionSlug),
    pageKey: blank(draft.pageKey),
    groupKey: blank(draft.groupKey),
    label: blank(draft.label),
    label_ar: blank(draft.label_ar),
    desc: blank(draft.desc),
    desc_ar: blank(draft.desc_ar),
    showInNav: draft.showInNav,
    showInFooter: draft.showInFooter,
    isEnabled: draft.isEnabled,
    sortOrder: draft.sortOrder,
  };
}

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

/** "All Products — /collections" → "All Products". */
function plainName(label: string): string {
  return label.split(" — ")[0] ?? label;
}

/**
 * The entry being edited or added — Stage 9.3 (prompts/admin-website-redesign.md).
 *
 * Its own component so `useUnsavedGuard` baselines on the values it opened
 * with: leaving the page with a half-edited entry asks first, and the dialog's
 * "Save and continue" saves it.
 */
function EntryForm({
  formKey,
  initial,
  isNew,
  siblings,
  targets,
  onClose,
}: {
  formKey: string;
  initial: DraftState;
  isNew: boolean;
  siblings: number;
  targets: NavTargetOptions;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [draft, setDraft] = useState<DraftState>(initial);
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const payload = toPayload(draft);
  const { markSaved } = useUnsavedGuard({ payload, save: () => persist(), pending: isPending });

  async function persist(): Promise<boolean> {
    setResult(null);
    const outcome = isNew
      ? await createNavLink({ ...payload, sortOrder: siblings })
      : await updateNavLink({ id: formKey, ...payload });
    if (!outcome.ok) {
      setResult(outcome);
      return false;
    }
    toast(outcome.message);
    markSaved();
    onClose();
    router.refresh();
    return true;
  }

  const set = (change: Partial<DraftState>) => setDraft((current) => ({ ...current, ...change }));

  return (
    <div className="space-y-4 border-t border-ground-border bg-stone/50 px-4 pb-5 pt-4 sm:ps-12">
      <AdminResultNotice result={result} />

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminSelect
          id={`${formKey}-targetType`}
          label="Opens"
          value={draft.targetType}
          options={
            draft.parentId === null && draft.columnKey === "COLLECTIONS"
              ? TARGET_OPTIONS
              : TARGET_OPTIONS.filter((option) => option.value !== "GROUP")
          }
          onChange={(value) => set({ targetType: value as NavTargetValue })}
          hint="A heading groups links beneath it; only Our Collections prints one."
        />

        {draft.targetType === "CATEGORY" ? (
          <AdminSelect
            id={`${formKey}-categorySlug`}
            label="Shelf"
            value={draft.categorySlug}
            error={fieldErrors.categorySlug}
            options={[{ value: "", label: "Choose a shelf…" }, ...targets.categories]}
            onChange={(value) => set({ categorySlug: value })}
            hint="Its collections appear beneath it by themselves."
          />
        ) : null}
        {draft.targetType === "COLLECTION" ? (
          <AdminSelect
            id={`${formKey}-collectionSlug`}
            label="Collection"
            value={draft.collectionSlug}
            error={fieldErrors.collectionSlug}
            options={[{ value: "", label: "Choose a collection…" }, ...targets.collections]}
            onChange={(value) => set({ collectionSlug: value })}
          />
        ) : null}
        {draft.targetType === "PAGE" ? (
          <AdminSelect
            id={`${formKey}-pageKey`}
            label="Page"
            value={draft.pageKey}
            error={fieldErrors.pageKey}
            options={[{ value: "", label: "Choose a page…" }, ...targets.pages]}
            onChange={(value) => set({ pageKey: value })}
          />
        ) : null}
        {draft.targetType === "GROUP" ? (
          <AdminSelect
            id={`${formKey}-groupKey`}
            label="Heading"
            value={draft.groupKey}
            error={fieldErrors.groupKey}
            options={[{ value: "", label: "Choose a heading…" }, ...targets.groups]}
            onChange={(value) => set({ groupKey: value })}
            hint="Heading names are translated with the site, so the set is fixed."
          />
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminInput
          id={`${formKey}-label`}
          label="Own wording"
          value={draft.label}
          error={fieldErrors.label}
          onChange={(value) => set({ label: value })}
          hint="Leave empty to use the page or collection's own name — already in both languages."
        />
        <AdminInput
          id={`${formKey}-label_ar`}
          label="Own wording — Arabic"
          value={draft.label_ar}
          error={fieldErrors.label_ar}
          dir="rtl"
          onChange={(value) => set({ label_ar: value })}
          hint={draft.label.trim() && !draft.label_ar.trim() ? "Empty: the Arabic site shows the English wording." : undefined}
        />
        <AdminInput
          id={`${formKey}-desc`}
          label="Small line beneath"
          value={draft.desc}
          error={fieldErrors.desc}
          onChange={(value) => set({ desc: value })}
          hint="Shown under the name in the menu. Optional."
        />
        <AdminInput
          id={`${formKey}-desc_ar`}
          label="Small line — Arabic"
          value={draft.desc_ar}
          error={fieldErrors.desc_ar}
          dir="rtl"
          onChange={(value) => set({ desc_ar: value })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminToggle id={`${formKey}-isEnabled`} label="Shown" checked={draft.isEnabled} onChange={(value) => set({ isEnabled: value })} />
        <AdminToggle id={`${formKey}-showInNav`} label="In the menu" checked={draft.showInNav} onChange={(value) => set({ showInNav: value })} />
        <AdminToggle id={`${formKey}-showInFooter`} label="In the footer" checked={draft.showInFooter} onChange={(value) => set({ showInFooter: value })} />
      </div>

      <div className="flex flex-wrap gap-3">
        <AdminButton
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await persist();
            })
          }
        >
          {isPending ? "Saving…" : isNew ? "Add to the menu" : "Save entry"}
        </AdminButton>
        <AdminButton variant="ghost" disabled={isPending} onClick={onClose}>
          Cancel
        </AdminButton>
      </div>
    </div>
  );
}

export default function NavigationEditor({
  links,
  targets,
}: {
  links: readonly AdminNavLink[];
  targets: NavTargetOptions;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  /** The row being edited, or `new:<column>:<parentId>` for an addition. */
  const [openRow, setOpenRow] = useState<string | null>(null);
  /** The row whose Remove has been pressed once. */
  const [armed, setArmed] = useState<string | null>(null);

  function run(work: () => Promise<{ ok: boolean; message: string }>) {
    setMessage(null);
    startTransition(async () => {
      const outcome = await work();
      setArmed(null);
      if (!outcome.ok) {
        setMessage(outcome.message);
        return;
      }
      toast(outcome.message);
      router.refresh();
    });
  }

  const topLevel = (column: NavColumnValue) =>
    links.filter((link) => link.column_key === column && link.parentId === null).sort((a, b) => a.sortOrder - b.sortOrder);

  const childrenOf = (id: string) => links.filter((link) => link.parentId === id).sort((a, b) => a.sortOrder - b.sortOrder);

  const find = (options: readonly { value: string; label: string }[], value: string | null) =>
    options.find((option) => option.value === value)?.label ?? value ?? "—";

  /** The name a visitor reads (before translation). */
  function nameOf(link: AdminNavLink): string {
    if (link.label) return link.label;
    switch (link.targetType) {
      case "CATEGORY":
        return plainName(find(targets.categories, link.categorySlug));
      case "COLLECTION":
        return find(targets.collections, link.collectionSlug);
      case "PAGE":
        return plainName(find(targets.pages, link.pageKey));
      case "GROUP":
        return find(targets.groups, link.groupKey);
    }
  }

  /** Collections a top-level shelf prints beneath itself without being listed. */
  function automaticOf(link: AdminNavLink): readonly { slug: string; name: string }[] {
    if (link.targetType !== "CATEGORY" || link.parentId !== null || link.column_key !== "COLLECTIONS" || !link.categorySlug) return [];
    const claimed = new Set(childrenOf(link.id).map((kid) => kid.collectionSlug).filter((slug) => slug !== null));
    return (targets.collectionsByCategory[link.categorySlug] ?? []).filter((collection) => !claimed.has(collection.slug));
  }

  /** What the row does, in words. */
  function describe(link: AdminNavLink): string {
    switch (link.targetType) {
      case "CATEGORY": {
        const auto = automaticOf(link);
        const shelf = plainName(find(targets.categories, link.categorySlug));
        return auto.length > 0 ? `Shelf ${shelf} — shows ${auto.map((item) => item.name).join(", ")}` : `Opens the ${shelf} shelf`;
      }
      case "COLLECTION":
        return `Opens the ${find(targets.collections, link.collectionSlug)} collection`;
      case "PAGE": {
        const label = find(targets.pages, link.pageKey);
        const path = label.split(" — ")[1];
        return path ? `Opens ${path}` : `Opens ${label}`;
      }
      case "GROUP": {
        const count = childrenOf(link.id).length;
        return `Heading over ${count} ${count === 1 ? "link" : "links"}`;
      }
    }
  }

  function toggleForm(key: string) {
    setOpenRow((current) => (current === key ? null : key));
  }

  function renderRow(link: AdminNavLink, index: number, total: number, indented: boolean) {
    const kids = childrenOf(link.id);
    const name = nameOf(link);
    const open = openRow === link.id;
    const arabicGap = (link.label && !link.label_ar) || (link.desc && !link.desc_ar);

    return (
      <li key={link.id} className={indented ? "border-s-2 border-ground-border/70 ms-4" : ""}>
        <div className={`flex items-center gap-2 border-b border-ground-border px-2 py-2.5 sm:gap-3 sm:px-3 ${open ? "bg-stone/50" : ""}`}>
          <span className="flex shrink-0 flex-col">
            <IconButton label={`Move ${name} up`} disabled={isPending || index === 0} onClick={() => run(() => moveNavLink({ id: link.id, direction: "up" }))}>
              <ArrowUp size={13} strokeWidth={1.5} />
            </IconButton>
            <IconButton label={`Move ${name} down`} disabled={isPending || index === total - 1} onClick={() => run(() => moveNavLink({ id: link.id, direction: "down" }))}>
              <ArrowDown size={13} strokeWidth={1.5} />
            </IconButton>
          </span>

          <button type="button" onClick={() => toggleForm(link.id)} aria-expanded={open} className="min-w-0 flex-1 cursor-pointer text-start">
            <span className="block truncate text-[14px] text-ground">{name}</span>
            <span className="block truncate text-[12px] text-ground-muted">{describe(link)}</span>
          </button>

          <span className="hidden shrink-0 flex-wrap justify-end gap-1.5 sm:flex">
            {!link.isEnabled ? <span className={`${CHIP} border-ground-border text-ground-muted`}>Hidden</span> : null}
            {link.isEnabled && !link.showInNav ? <span className={`${CHIP} border-ground-border text-ground-muted`}>Footer only</span> : null}
            {link.isEnabled && !link.showInFooter ? <span className={`${CHIP} border-ground-border text-ground-muted`}>Menu only</span> : null}
            {arabicGap ? <span className={`${CHIP} border-warning/40 text-warning`}>Arabic missing</span> : null}
          </span>

          <button
            type="button"
            onClick={() => toggleForm(link.id)}
            className={`h-8 shrink-0 cursor-pointer rounded-lg border px-3 text-[12px] transition-colors duration-300 ${
              open ? "border-ground bg-ground text-ground-bg" : "border-ground-border text-ground hover:border-gold/40"
            }`}
          >
            {open ? "Close" : "Edit"}
          </button>
          {armed === link.id ? (
            <span className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={isPending}
                onClick={() => run(() => deleteNavLink(link.id))}
                className="h-8 cursor-pointer rounded-lg border border-danger/50 px-3 text-[12px] text-danger transition-colors hover:bg-danger/10"
              >
                Remove
              </button>
              <button type="button" onClick={() => setArmed(null)} className="h-8 cursor-pointer px-2 text-[12px] text-ground-muted underline underline-offset-4">
                Keep
              </button>
            </span>
          ) : (
            <IconButton label={`Remove ${name} from the menu`} disabled={isPending} onClick={() => setArmed(link.id)}>
              <X size={14} strokeWidth={1.5} />
            </IconButton>
          )}
        </div>

        {open ? (
          <EntryForm key={link.id} formKey={link.id} initial={draftFrom(link)} isNew={false} siblings={total} targets={targets} onClose={() => setOpenRow(null)} />
        ) : null}

        {kids.length > 0 || link.targetType === "GROUP" ? (
          <ul>
            {kids.map((child, childIndex) => renderRow(child, childIndex, kids.length, true))}
            <li className="ms-4 border-s-2 border-ground-border/70 px-3 py-2">
              <AddButton onClick={() => toggleForm(`new:${link.column_key}:${link.id}`)}>Add a link under “{name}”</AddButton>
              {openRow === `new:${link.column_key}:${link.id}` ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-ground-border">
                  <EntryForm
                    formKey={`new:${link.column_key}:${link.id}`}
                    initial={emptyDraft(link.column_key, link.id, kids.length)}
                    isNew
                    siblings={kids.length}
                    targets={targets}
                    onClose={() => setOpenRow(null)}
                  />
                </div>
              ) : null}
            </li>
          </ul>
        ) : null}
      </li>
    );
  }

  /** The menu as a visitor sees it (English names, shown entries only). */
  const preview = (
      <div className="grid gap-3 rounded-xl bg-[#141310] p-4 text-[#efe6d2] sm:grid-cols-3 sm:p-5">
        {COLUMNS.map((column) => (
          <div key={column.value} className="space-y-1.5">
            <p className="font-heading text-[10px] uppercase tracking-[0.22em] text-[#c8a96a]">{column.title}</p>
            {topLevel(column.value)
              .filter((link) => link.isEnabled && link.showInNav)
              .map((link) => {
                const kids = childrenOf(link.id).filter((kid) => kid.isEnabled && kid.showInNav);
                const below = [...kids.map((kid) => nameOf(kid)), ...automaticOf(link).map((item) => item.name)];
                return (
                  <div key={link.id} className="text-[13px] leading-snug">
                    {nameOf(link)}
                    {below.length > 0 ? <span className="block ps-3 text-[12px] text-[#b9ae98]">{below.join(" · ")}</span> : null}
                  </div>
                );
              })}
          </div>
        ))}
      </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <AdminResultNotice result={message ? { ok: false, message } : null} />

      <section className="space-y-3">
        <h3 className="font-heading text-[13px] uppercase tracking-[0.16em] text-ground">What visitors see</h3>
        {preview}
        <p className="text-[12px] text-ground-muted">
          The header menu, in English. The footer lists the same links. Moves and removals apply at once; an edited entry
          is saved with its own button.
        </p>
      </section>

      {COLUMNS.map((column) => {
        const rows = topLevel(column.value);
        const key = `new:${column.value}:`;

        return (
          <AdminCard key={column.value} title={column.title} hint={column.hint}>
            <ul className="overflow-hidden rounded-xl border border-ground-border bg-ivory/40 [&>li:last-child>div]:border-b-0">
              {rows.map((link, index) => renderRow(link, index, rows.length, false))}
            </ul>
            <div>
              <AddButton onClick={() => toggleForm(key)}>Add to {column.title}</AddButton>
              {openRow === key ? (
                <div className="mt-3 overflow-hidden rounded-lg border border-ground-border">
                  <EntryForm formKey={key} initial={emptyDraft(column.value, null, rows.length)} isNew siblings={rows.length} targets={targets} onClose={() => setOpenRow(null)} />
                </div>
              ) : null}
            </div>
          </AdminCard>
        );
      })}
    </div>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center text-ground-muted transition-colors duration-300 hover:text-ground-accent disabled:pointer-events-none disabled:opacity-25"
    >
      {children}
    </button>
  );
}

function AddButton({
  disabled,
  onClick,
  children,
}: {
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-2 border border-ground-border px-4 py-2 font-heading text-[9px] uppercase tracking-[0.2em] text-ground-muted transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-gold/40 hover:text-ground-accent disabled:pointer-events-none disabled:opacity-30"
    >
      <Plus size={12} strokeWidth={1.25} />
      {children}
    </button>
  );
}
