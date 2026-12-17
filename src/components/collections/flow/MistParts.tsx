"use client";

import type { MutableRefObject } from "react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { useDictionary } from "@/src/providers/i18n-provider";

import Pyramid from "./Pyramid";
import type { MistBottle } from "./types";

/**
 * Pieces the three mist openings share (`prompts/mist-openings.md`): the
 * progress ticks and the buy column — the Rotunda's info row, one for one.
 */
export function MistTicks({
  names,
  index,
  label,
  onPick,
  barRefs,
}: {
  names: readonly string[];
  index: number;
  label: string;
  onPick: (k: number) => void;
  barRefs: MutableRefObject<(HTMLElement | null)[]>;
}) {
  if (names.length < 2) return null;
  return (
    <div className="kf-ro-ticks" role="tablist" aria-label={label}>
      {names.map((name, k) => (
        <button key={`${name}-${k}`} type="button" role="tab" aria-selected={k === index} aria-label={name} onClick={() => onPick(k)}>
          <i
            ref={(node) => {
              barRefs.current[k] = node;
            }}
          />
        </button>
      ))}
    </div>
  );
}

/** Top · Heart · Base, then price, Add to bag and Discover. */
export function MistBuy({ bottle }: { bottle: MistBottle }) {
  const copy = useDictionary().collectionsFlow;
  return (
    <>
      <Pyramid bottle={bottle} tiers={copy.tiers} />
      <div className="kf-row">
        <ProductPrice priceInCents={bottle.priceInCents} promotion={bottle.promotion} showPercent className="kf-price" />
        <BagButton productId={bottle.id} inventory={bottle.inventory} label={copy.addToBag} className="kf-btn kf-btn-gold" />
        <LocaleLink href={bottle.href} className="kf-btn kf-btn-line">
          {copy.discover}
        </LocaleLink>
      </div>
    </>
  );
}
