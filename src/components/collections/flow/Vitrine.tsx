"use client";

import { useCallback, useRef, type CSSProperties } from "react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatVolume, joinTokens } from "@/src/lib/format";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { pad2 } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import { stoneHue, stoneSwatch } from "./palettes";
import Pyramid from "./Pyramid";
import type { FlowBottle } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * Gemstone — the vitrine (`prompts/collections-bottle-flow.md`).
 *
 * The Gemstone bottle is clear glass, so the stone is the light: a beam
 * travels along a glass shelf and lights one bottle, the room fills with that
 * stone's colour, and the lit bottle stands large before a slowly turning
 * octagon — the cap's shape. A specimen label carries the name, the origin
 * line, the notes and the price. The shelf is the menu.
 */
const SLIDE_MS = 5000;

export default function Vitrine({ bottles, collectionName }: { bottles: FlowBottle[]; collectionName: string }) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow;
  const n = bottles.length;
  const progressRef = useRef<HTMLElement>(null);

  const onProgress = useCallback(
    (active: number, p: number) => {
      if (progressRef.current) progressRef.current.style.width = `${((active + p) / n) * 100}%`;
    },
    [n],
  );

  const flow = useAutoFlow({ count: n, ms: SLIDE_MS, onProgress });
  const { index } = flow;
  const { shown, out } = flow;
  const active = bottles[index]!;
  const current = bottles[shown]!;

  const kind = joinTokens(collectionName, formatVolume(current.volumeMl));

  return (
    <section
      {...flow.rootProps}
      className="kf kf-gem"
      style={{ "--hue": stoneHue(active.slug), "--n": n, "--i": index } as CSSProperties}
      aria-roledescription="carousel"
      aria-label={interpolate(copy.gemstone.label, { name: collectionName, count: n })}
    >
      <h1 className="sr-only">{collectionName}</h1>
      <div className="kf-gem-flood" aria-hidden="true" />
      <div className="kf-gem-grain" aria-hidden="true" />

      <div className="kf-wrap">
        <div className="kf-gem-grid">
          <div className={`kf-specimen kf-swap${out ? " is-out" : ""}`} aria-live="polite">
            <div className="kf-specimen-top">
              <span>{interpolate(copy.gemstone.specimen, { n: pad2(shown + 1), total: pad2(n) })}</span>
              {kind ? <span>{kind}</span> : null}
            </div>
            <h2 dir={locale === "ar" ? "ltr" : undefined} className="kf-specimen-name">
              {current.name}
            </h2>
            {current.subtitle ? (
              <p dir="auto" className="kf-origin">
                {current.subtitle}
              </p>
            ) : null}
            <Pyramid bottle={current} tiers={copy.tiers} />
            <div className="kf-row">
              <ProductPrice priceInCents={current.priceInCents} promotion={current.promotion} showPercent className="kf-price" />
              <BagButton productId={current.id} inventory={current.inventory} label={copy.addToBag} className="kf-btn kf-btn-gold" />
              <LocaleLink href={current.href} className="kf-btn kf-btn-line">
                {copy.discover}
              </LocaleLink>
            </div>
          </div>

          <div className="kf-vitrine">
            <span className="kf-glow" aria-hidden="true" />
            <span className="kf-facet" aria-hidden="true">
              <svg viewBox="0 0 100 100">
                <polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" />
                <polygon points="36,14 64,14 86,36 86,64 64,86 36,86 14,64 14,36" />
                <polygon points="50,2 98,50 50,98 2,50" />
                <polygon points="30,2 50,14 70,2" />
                <polygon points="98,30 86,50 98,70" />
                <polygon points="70,98 50,86 30,98" />
                <polygon points="2,70 14,50 2,30" />
              </svg>
            </span>
            {bottles.map((bottle, k) => (
              <div key={bottle.id} className={`kf-gb${k === index ? " is-on" : ""}`} aria-hidden={k !== index}>
                <FlowBottleImage bottle={bottle} sizes="(min-width: 900px) 200px, 140px" priority={k === 0} />
              </div>
            ))}
          </div>
        </div>

        <div className="kf-shelf">
          <FlowControls
            className="kf-gem-ctrl"
            paused={flow.paused}
            onPrev={flow.prev}
            onNext={flow.next}
            onToggle={flow.togglePause}
          />
          <span className="kf-beam" aria-hidden="true" />
          <span className="kf-shelf-glass" aria-hidden="true" />
          <div className="kf-slots" role="tablist" aria-label={copy.gemstone.choose}>
            {bottles.map((bottle, k) => (
              <button
                key={bottle.id}
                type="button"
                role="tab"
                aria-selected={k === index}
                className="kf-slot"
                style={{ "--c": stoneSwatch(bottle.slug, "dot") } as CSSProperties}
                onClick={() => flow.go(k)}
              >
                <FlowBottleImage bottle={bottle} sizes="60px" alt="" />
                <span className="kf-lab">
                  <i className="kf-dot" />
                  <span>{bottle.name}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="kf-gem-progress" aria-hidden="true">
            <i ref={progressRef} />
          </div>
        </div>
      </div>
    </section>
  );
}
