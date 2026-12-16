"use client";

/**
 * The delivery sheet — Stage 8.5 (prompts/admin-catalogue-redesign.md).
 *
 * One row per live product: how many are on the shelf now, a box for how many
 * arrived, and what the count will be after. Empty boxes are skipped. The bar
 * at the bottom says how many products and bottles are about to be added, and
 * the save goes through `receiveDelivery()` — the same database function as
 * "Add stock" on a single product, so every line lands in Stock history.
 *
 * Guarded like every editor: leaving with numbers typed asks first.
 */

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { receiveDelivery } from "@/src/actions/admin/inventory";
import AdminCard from "@/src/components/admin/AdminCard";
import AdminLink from "@/src/components/admin/AdminLink";
import { AdminInput, AdminResultNotice } from "@/src/components/admin/fields";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";

export interface DeliveryProduct {
  slug: string;
  name: string;
  sku: string;
  collection: string;
  collectionOrder: number;
  onHand: number;
}

const ALL = "all";

function toCount(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

export default function DeliveryForm({ products, quantitiesHref }: { products: DeliveryProduct[]; quantitiesHref: string }) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [isPending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [arrived, setArrived] = useState<Record<string, string>>({});
  const [shelf, setShelf] = useState<string>(ALL);
  const [result, setResult] = useState<AdminActionResult | null>(null);

  const collections = useMemo(() => Array.from(new Set(products.map((product) => product.collection))), [products]);

  const lines = useMemo(
    () =>
      products
        .map((product) => ({ slug: product.slug, quantity: toCount(arrived[product.slug] ?? "") }))
        .filter((line): line is { slug: string; quantity: number } => line.quantity !== null),
    [products, arrived],
  );
  const invalid = lines.filter((line) => !Number.isInteger(line.quantity) || line.quantity < 1);
  const valid = lines.filter((line) => Number.isInteger(line.quantity) && line.quantity >= 1);
  const bottles = valid.reduce((sum, line) => sum + line.quantity, 0);

  const payload = { note: note.trim(), lines };
  const { markSaved } = useUnsavedGuard({ payload, save: () => persist(), pending: isPending });

  async function persist(): Promise<boolean> {
    if (invalid.length > 0 || valid.length === 0) return false;
    setResult(null);
    const outcome = await receiveDelivery({ note: note.trim(), lines: valid });
    setResult(outcome.ok ? null : outcome);
    if (outcome.ok) {
      toast(outcome.message);
      setArrived({});
      setNote("");
      markSaved();
      router.refresh();
    } else {
      router.refresh();
    }
    return outcome.ok;
  }

  const shown = shelf === ALL ? products : products.filter((product) => product.collection === shelf);
  const groups = collections
    .filter((name) => shelf === ALL || name === shelf)
    .map((name) => ({ name, items: shown.filter((product) => product.collection === name) }))
    .filter((group) => group.items.length > 0);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await persist();
        });
      }}
      className="max-w-3xl space-y-6 pb-28"
    >
      <AdminResultNotice result={result} />

      <AdminCard title="The delivery" hint="Optional. Saved as the reason on every line in Stock history, so you can find this delivery later.">
        <AdminInput
          id="note"
          label="Note"
          value={note}
          onChange={setNote}
          placeholder="Supplier, invoice number or date"
          hint="Up to 120 characters."
        />
      </AdminCard>

      <AdminCard title="What arrived" hint="Leave a box empty for a product that was not in this delivery.">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show one collection">
          {[ALL, ...collections].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={shelf === name}
              onClick={() => setShelf(name)}
              className={`h-8 cursor-pointer rounded-full border px-3 text-[12px] transition-colors duration-300 ${
                shelf === name ? "border-gold bg-gold/10 text-ground-accent" : "border-ground-border text-ground-muted hover:border-gold/40"
              }`}
            >
              {name === ALL ? "All collections" : name}
            </button>
          ))}
        </div>

        {groups.map((group) => (
          <div key={group.name} className="space-y-1">
            <h4 className="pt-2 text-[12px] uppercase tracking-[0.14em] text-ground-muted">{group.name}</h4>
            <div className="hidden grid-cols-[1fr_4.5rem_6rem_4.5rem] gap-3 px-1 text-[11px] text-ground-muted sm:grid">
              <span>Product</span>
              <span className="text-end">Now</span>
              <span className="text-end">Arrived</span>
              <span className="text-end">After</span>
            </div>
            <ul className="divide-y divide-ground-border">
              {group.items.map((product) => {
                const raw = arrived[product.slug] ?? "";
                const count = toCount(raw);
                const bad = count !== null && (!Number.isInteger(count) || count < 1);
                const after = count !== null && !bad ? product.onHand + count : null;
                return (
                  <li key={product.slug} className="grid grid-cols-[1fr_6rem] items-center gap-x-3 gap-y-1 px-1 py-2 sm:grid-cols-[1fr_4.5rem_6rem_4.5rem]">
                    <label htmlFor={`arrived-${product.slug}`} className="min-w-0">
                      <span className="block truncate text-[14px] text-ground">{product.name}</span>
                      <span className="block text-[11px] text-ground-muted">
                        {product.sku}
                        <span className="sm:hidden"> · now {product.onHand}{after !== null ? ` → ${after}` : ""}</span>
                      </span>
                    </label>
                    <span className="hidden text-end text-[13px] tabular-nums text-ground-muted sm:block">{product.onHand}</span>
                    <input
                      id={`arrived-${product.slug}`}
                      inputMode="numeric"
                      autoComplete="off"
                      value={raw}
                      placeholder="0"
                      aria-invalid={bad || undefined}
                      onChange={(event) => setArrived((current) => ({ ...current, [product.slug]: event.target.value }))}
                      className={`field h-10 w-full text-end tabular-nums ${bad ? "border-danger" : ""}`}
                    />
                    <span className={`hidden text-end text-[13px] tabular-nums sm:block ${after !== null ? "text-success" : "text-ground-muted"}`}>
                      {after ?? "—"}
                    </span>
                    {bad ? <span className="col-span-full text-[12px] text-danger">Whole bottles only, 1 or more.</span> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </AdminCard>

      <p className="text-[12px] text-ground-muted">
        Correcting a count after a recount? Use{" "}
        <AdminLink href={quantitiesHref} className="text-ground-accent">
          Quantities
        </AdminLink>{" "}
        instead — a delivery only adds.
      </p>

      {valid.length > 0 || invalid.length > 0 || isPending ? (
        <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 px-3 lg:bottom-4 lg:ps-[calc(16rem+1.5rem)] lg:pe-6">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-ground-border bg-ivory px-4 py-3 shadow-3">
            <p className="text-[13px] text-ground" aria-live="polite">
              {invalid.length > 0 ? (
                <span className="text-danger">Fix the highlighted {invalid.length === 1 ? "box" : "boxes"} first.</span>
              ) : (
                <>
                  <strong className="font-medium">{valid.length}</strong> {valid.length === 1 ? "product" : "products"} ·{" "}
                  <strong className="font-medium">{bottles}</strong> {bottles === 1 ? "bottle" : "bottles"} arriving
                </>
              )}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setArrived({})}
                className="h-10 cursor-pointer rounded-lg border border-ground-border bg-transparent px-4 text-[13px] text-ground transition-colors duration-300 hover:border-gold/40 disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={isPending || invalid.length > 0 || valid.length === 0}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-ground bg-ground px-5 text-[13px] text-ground-bg transition-opacity duration-300 hover:opacity-90 disabled:opacity-60"
              >
                {isPending ? <Loader2 size={14} strokeWidth={1.75} aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : null}
                Add to stock
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </form>
  );
}
