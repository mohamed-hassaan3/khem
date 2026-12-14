"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Lock } from "lucide-react";

import AdminLink from "@/src/components/admin/AdminLink";
import { PILL, SECONDARY_BUTTON } from "@/src/components/admin/home/ui";
import { moveSection, toggleSection } from "@/src/actions/admin/landing";
import {
  SECTION_REGISTRY,
  type LandingSection,
  type LandingSectionKey,
} from "@/src/lib/landing-sections";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import { AdminFailureToast } from "@/src/components/admin/fields";

/**
 * Step 3 — the sections, top to bottom as visitors scroll.
 *
 * Each row: its position, up/down arrows, its name and where its items come
 * from, a show/hide switch, and — when there is something to edit here — an
 * Edit button that opens the section's editor in place. One row open at a time,
 * so the page never becomes a wall of forms.
 *
 * Moving and hiding save immediately, as they always have; the editors inside
 * a row save with their own button.
 */
export default function HomeSectionsList({
  sections,
  editors,
  sourceHrefs,
}: {
  sections: readonly LandingSection[];
  /** Server-rendered editors, keyed by section. A key with none has no Edit. */
  editors: Partial<Record<LandingSectionKey, ReactNode>>;
  /** Each section's "from …" link, already localised. */
  sourceHrefs: Partial<Record<LandingSectionKey, string>>;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [open, setOpen] = useState<LandingSectionKey | null>(null);
  const [pendingKey, setPendingKey] = useState<LandingSectionKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const movable = sections.filter((section) => !section.isPinned);

  function run(
    key: LandingSectionKey,
    work: () => Promise<{ ok: boolean; message: string }>,
  ) {
    setPendingKey(key);
    setError(null);
    startTransition(async () => {
      const outcome = await work();
      setPendingKey(null);
      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }
      toast(outcome.message);
      router.refresh();
    });
  }

  return (
    <>
      <AdminFailureToast message={error} />
      {error ? (
        <p role="alert" className="px-5 pb-3 text-[12px] text-danger sm:px-6">
          {error}
        </p>
      ) : null}

      <ol className="m-0 flex list-none flex-col gap-px border-t border-ground-border bg-ground-border p-0">
        {sections.map((section, position) => {
          const meta = SECTION_REGISTRY[section.key];
          const index = movable.indexOf(section);
          const busy = isPending && pendingKey === section.key;
          const editor = editors[section.key];
          const isOpen = open === section.key;
          const panelId = `section-panel-${section.key}`;
          const href = sourceHrefs[section.key];

          return (
            <li
              key={section.key}
              className={
                isOpen
                  ? "bg-ivory shadow-[inset_3px_0_0_var(--color-gold-deep)]"
                  : section.isEnabled
                    ? "bg-ivory"
                    : "bg-[#f2efe9]"
              }
            >
              <div className="grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:grid-cols-[24px_30px_minmax(0,1fr)_auto] sm:gap-4 sm:px-5">
                <span className="text-[12px] tabular-nums text-ground-subtle">
                  {String(position + 1).padStart(2, "0")}
                </span>

                {/* Arrows — beside the name on a wide screen, inside the panel on a phone. */}
                <span className="hidden sm:block">
                  {section.isPinned ? (
                    <Lock
                      size={15}
                      strokeWidth={1.5}
                      className="text-ground-subtle"
                      aria-label="Fixed position"
                    />
                  ) : (
                    <MoveButtons
                      name={meta.name}
                      busy={busy}
                      canUp={index > 0}
                      canDown={index < movable.length - 1}
                      onMove={(direction) =>
                        run(section.key, () => moveSection({ key: section.key, direction }))
                      }
                    />
                  )}
                </span>

                <div className="min-w-0">
                  {editor ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : section.key)}
                      className="min-h-11 w-full text-start sm:hidden"
                    >
                      <RowTitle name={meta.name} enabled={section.isEnabled} />
                    </button>
                  ) : null}
                  <div className={editor ? "max-sm:hidden" : ""}>
                    <RowTitle name={meta.name} enabled={section.isEnabled} />
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ground-muted max-sm:hidden">
                    {meta.source}
                    {href && meta.sourceLabel ? (
                      <>
                        {" · from "}
                        <AdminLink href={href} className="text-ground-accent underline-offset-4 hover:underline">
                          {meta.sourceLabel}
                        </AdminLink>
                      </>
                    ) : null}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {editor ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : section.key)}
                      className={`${SECONDARY_BUTTON} min-h-9 max-sm:hidden ${
                        isOpen ? "border-ink! bg-ink! text-ivory!" : ""
                      }`}
                    >
                      {isOpen ? "Close" : "Edit"}
                    </button>
                  ) : null}
                  {section.isPinned ? (
                    <span className="text-[12px] text-ground-muted">Shown</span>
                  ) : (
                    <Switch
                      label={`Show ${meta.name}`}
                      checked={section.isEnabled}
                      disabled={busy}
                      onChange={(isEnabled) =>
                        run(section.key, () => toggleSection({ key: section.key, isEnabled }))
                      }
                    />
                  )}
                </div>
              </div>

              {editor && isOpen ? (
                <div
                  id={panelId}
                  className="space-y-6 px-4 pb-6 sm:ps-[94px] sm:pe-5"
                >
                  {/* What a phone hides from the row, it shows here. */}
                  <div className="space-y-3 sm:hidden">
                    <p className="text-[12px] leading-relaxed text-ground-muted">
                      {meta.source}
                      {href && meta.sourceLabel ? (
                        <>
                          {" · from "}
                          <AdminLink href={href} className="text-ground-accent underline">
                            {meta.sourceLabel}
                          </AdminLink>
                        </>
                      ) : null}
                    </p>
                    {section.isPinned ? null : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busy || index <= 0}
                          onClick={() =>
                            run(section.key, () => moveSection({ key: section.key, direction: "up" }))
                          }
                          className={`${SECONDARY_BUTTON} min-h-11`}
                        >
                          ↑ Move up
                        </button>
                        <button
                          type="button"
                          disabled={busy || index >= movable.length - 1}
                          onClick={() =>
                            run(section.key, () => moveSection({ key: section.key, direction: "down" }))
                          }
                          className={`${SECONDARY_BUTTON} min-h-11`}
                        >
                          ↓ Move down
                        </button>
                      </div>
                    )}
                  </div>
                  {editor}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function RowTitle({ name, enabled }: { name: string; enabled: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className={`text-[14px] font-semibold ${enabled ? "text-ground" : "text-ground-muted"}`}>
        {name}
      </span>
      {enabled ? null : <span className={`${PILL} bg-sand text-ground-muted`}>Hidden</span>}
    </span>
  );
}

function MoveButtons({
  name,
  busy,
  canUp,
  canDown,
  onMove,
}: {
  name: string;
  busy: boolean;
  canUp: boolean;
  canDown: boolean;
  onMove: (direction: "up" | "down") => void;
}) {
  const button =
    "grid h-5.5 w-7 place-items-center rounded border border-ground-border bg-ivory text-ground-muted transition-colors duration-300 hover:border-gold/50 hover:text-ground-accent focus-visible:outline-2 focus-visible:outline-ground-accent disabled:pointer-events-none disabled:opacity-30";
  return (
    <span className="flex flex-col gap-0.5">
      <button
        type="button"
        aria-label={`Move ${name} up`}
        disabled={busy || !canUp}
        onClick={() => onMove("up")}
        className={button}
      >
        <ArrowUp size={12} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Move ${name} down`}
        disabled={busy || !canDown}
        onClick={() => onMove("down")}
        className={button}
      >
        <ArrowDown size={12} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </span>
  );
}

/** A real switch: `role="switch"`, labelled, 44px tall to the touch. */
function Switch({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="grid h-11 w-12 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ground-accent disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={`relative block h-5.5 w-10 rounded-full transition-colors duration-300 ${
          checked ? "bg-ink" : "bg-dim"
        }`}
      >
        <span
          className={`absolute top-0.75 size-4 rounded-full bg-white transition-[left] duration-300 ease-luxury-bezier ${
            checked ? "left-5.25" : "left-0.75"
          }`}
        />
      </span>
    </button>
  );
}
