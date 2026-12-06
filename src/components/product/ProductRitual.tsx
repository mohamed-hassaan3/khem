"use client";

/**
 * Wear it · Layer it · Carry it — the perfume with the Body Mist and Hair Mist
 * that share its name (prompts/pdp-materials-story.md, Stage B, decision 6).
 *
 * Derived, never authored: the page passes whichever companions exist, and the
 * section is not rendered at all when there are none. "Add all three" adds each
 * item through the bag's own `addLine` at its own price — no bundle, no new
 * pricing — capped by each item's stock like any other add.
 */
import { Check, Plus } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatVolume } from "@/src/lib/format";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useCart } from "@/src/providers/cart-provider";
import { useDictionary } from "@/src/providers/i18n-provider";
import type { ProductPromotion } from "@/src/types/marketing";

export interface RitualItem {
  role: "wear" | "layer" | "carry";
  id: string;
  name: string;
  /** "Eau de Parfum", "Body Mist", "Hair Mist" — the format line. */
  kind: string;
  href: string;
  imageUrl: string;
  imageAlt: string;
  priceInCents: number;
  promotion: ProductPromotion | null;
  volumeMl: number | null;
  inventory: number;
}

const CONFIRMATION_MS = 2400;

/** One accord's row, for the collection pages' tabbed ritual. */
export interface RitualGroup {
  key: string;
  /** The accord's name, printed on its tab. */
  label: string;
  items: RitualItem[];
}

/**
 * `items`: one accord (the perfume page). `groups`: several accords behind tabs
 * (the collection editions, `prompts/collection-pages-journeys.md`); a single
 * group prints no tabs.
 */
export default function ProductRitual({
  id,
  items,
  groups,
}: {
  id: string;
  items?: RitualItem[];
  groups?: readonly RitualGroup[];
}) {
  const all: readonly RitualGroup[] = groups ?? (items ? [{ key: "only", label: "", items }] : []);
  const [activeKey, setActiveKey] = useState(all[0]?.key ?? "");
  const current = all.find((group) => group.key === activeKey) ?? all[0];
  const shown = current?.items ?? [];
  const dict = useDictionary();
  const copy = dict.productStory;
  const { addLine } = useCart();
  const [added, setAdded] = useState<string | "all" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function confirm(key: string) {
    setAdded(key);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(null), CONFIRMATION_MS);
  }

  const buyable = shown.filter((item) => item.inventory > 0);

  return (
    <section id={id} className="ground-obsidian scroll-mt-[calc(var(--chrome-h,3.5rem)+3.25rem)] bg-ground-bg px-4 py-16 text-ground sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-350">
        <p className="text-[10px] uppercase tracking-[0.28em] text-ground-accent">{copy.ritualEyebrow}</p>
        <h2 className="mt-3 font-heading text-[clamp(1.9rem,4vw,3.6rem)] font-normal leading-tight">{copy.ritualTitle}</h2>
        <p className="mt-4 max-w-[54ch] text-[14px] leading-relaxed text-ground-muted">{copy.ritualIntro}</p>

        {all.length > 1 ? (
          <div role="group" aria-label={copy.ritualTitle} className="khem-scroll-track mt-8 flex gap-2 overflow-x-auto">
            {all.map((group) => (
              <button
                key={group.key}
                type="button"
                aria-pressed={group.key === current?.key}
                onClick={() => {
                  setActiveKey(group.key);
                  setAdded(null);
                }}
                dir="auto"
                className={`h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 font-heading text-[12px] tracking-[0.12em] transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent ${
                  group.key === current?.key
                    ? "border-ivory bg-ivory text-ink"
                    : "border-ground-border text-ground-muted hover:border-ground-accent/60 hover:text-ground"
                }`}
              >
                {group.label}
              </button>
            ))}
          </div>
        ) : null}

        <ul className="mt-10 grid gap-3 lg:grid-cols-3 lg:gap-5">
          {shown.map((item) => {
            const soldOut = item.inventory === 0;
            const volume = formatVolume(item.volumeMl);
            return (
              <li key={item.id} className="grid grid-cols-[7.5rem_1fr] overflow-hidden bg-ivory text-ink lg:grid-cols-1">
                <LocaleLink href={item.href} className="group relative block min-h-40 overflow-hidden lg:aspect-[4/5]">
                  <Image
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 30vw, 120px"
                    className="object-cover transition-transform duration-[1600ms] ease-luxury-bezier group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 start-3 hidden font-heading text-[clamp(1.8rem,2.6vw,2.8rem)] tracking-[0.04em] text-ivory [text-shadow:0_2px_24px_rgba(0,0,0,0.45)] lg:block">
                    {copy.verbs[item.role]}
                  </span>
                </LocaleLink>
                <div className="grid content-start gap-1.5 p-4 lg:p-5">
                  <p className="text-[9.5px] uppercase tracking-[0.24em] text-gold-deep">
                    {/* On a phone the photograph is too narrow to carry the verb. */}
                    <span className="lg:hidden">{copy.verbs[item.role]} · </span>
                    {item.kind}
                    {volume ? ` · ${volume}` : ""}
                  </p>
                  <LocaleLink href={item.href} className="font-heading text-[16px] tracking-[0.06em] no-underline">
                    {item.name}
                  </LocaleLink>
                  <p className="text-[14px] italic leading-snug text-ink/65">{copy.when[item.role]}</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <ProductPrice priceInCents={item.priceInCents} promotion={item.promotion} inline className="text-[13px]" />
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        addLine(item.id, 1, item.inventory);
                        confirm(item.id);
                      }}
                      aria-label={soldOut ? dict.product.soldOut : interpolate(copy.addOne, { name: `${item.name} ${item.kind}` })}
                      className="grid size-9 place-items-center rounded-full border border-ink/40 transition-colors duration-500 ease-luxury-bezier hover:bg-ink hover:text-ivory disabled:opacity-30"
                    >
                      {added === item.id || added === "all" ? (
                        <Check size={15} strokeWidth={1.25} aria-hidden="true" />
                      ) : (
                        <Plus size={15} strokeWidth={1.25} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {buyable.length > 1 ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ground-border pt-6">
            <p className="text-[14px] text-ground-muted" aria-live="polite">
              {added === "all" ? copy.addedAll : ""}
            </p>
            <button
              type="button"
              onClick={() => {
                buyable.forEach((item) => addLine(item.id, 1, item.inventory));
                confirm("all");
              }}
              className="btn btn-primary h-12 rounded-md px-8 text-[11px] tracking-[0.22em]"
            >
              {buyable.length === 2 ? copy.addBoth : copy.addAll}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
