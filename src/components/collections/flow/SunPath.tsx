"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatVolume, joinTokens } from "@/src/lib/format";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { pad2 } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import Pyramid from "./Pyramid";
import { sunStop } from "./palettes";
import type { FlowBottle } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * Signature — the sun's path (`prompts/collections-bottle-flow.md`).
 *
 * The six bottles walk an elliptical arc from dawn to night. The active one
 * stands at the apex in front of the sun; its neighbours shrink down the arc;
 * the sky, the sun's colour and the hollow name behind change with it, and the
 * text turns ivory at sunset and night. Positions are pure CSS transforms in
 * container units (see `.kf-sb` in globals.css), so the first frame is placed
 * before any JavaScript runs.
 */
const SLIDE_MS = 5200;

/** Offsets around the circle: −3 … 2 for six bottles. */
function offsetOf(k: number, active: number, n: number): number {
  let off = (((k - active) % n) + n) % n;
  if (off > n / 2) off -= n;
  return off;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

export default function SunPath({ bottles, collectionName }: { bottles: FlowBottle[]; collectionName: string }) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow;
  const n = bottles.length;
  const barRefs = useRef<(HTMLElement | null)[]>([]);

  const onProgress = useCallback((active: number, p: number) => {
    barRefs.current.forEach((bar, k) => {
      if (bar) bar.style.width = k === active ? `${p * 100}%` : k < active ? "100%" : "0";
    });
  }, []);

  const flow = useAutoFlow({ count: n, ms: SLIDE_MS, onProgress });
  const { index } = flow;
  const { shown, out } = flow;

  // A bottle that wraps from one end of the circle to the other must not fly
  // across the arc: it jumps (transform not transitioned) and only fades.
  const offsets = bottles.map((_, k) => offsetOf(k, index, n));
  const jumping = offsets.map(
    (off, k) => flow.previous !== null && Math.abs(off - offsetOf(k, flow.previous, n)) > 2,
  );

  // The dashed path is drawn in pixels so its dashes stay even.
  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => setBox({ w: stage.clientWidth, h: stage.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const names = useMemo(() => bottles.map((bottle) => bottle.name), [bottles]);
  const active = bottles[index]!;
  const stop = sunStop(active.slug);
  const current = bottles[shown]!;
  const currentStop = sunStop(current.slug);

  const ellipse = box
    ? (() => {
        const small = box.w < 700;
        const rx = box.w * (small ? 0.62 : 0.44);
        const ry = small ? 70 : 150;
        const apex = box.h * (small ? 0.86 : 0.8);
        return { cx: box.w / 2, cy: apex + ry, rx, ry };
      })()
    : null;

  const meta = joinTokens(
    current.concentration ? dict.product.concentrations[current.concentration] : null,
    formatVolume(current.volumeMl),
  );
  const hourWord = currentStop.hour ? copy.signature.hours[currentStop.hour] : null;

  return (
    <section
      {...flow.rootProps}
      className={`kf kf-sig${stop.ink === "light" ? " is-night" : ""}`}
      aria-roledescription="carousel"
      aria-label={interpolate(copy.signature.label, { name: collectionName, count: n })}
    >
      <h1 className="sr-only">{collectionName}</h1>
      {bottles.map((bottle, k) => (
        <div
          key={bottle.id}
          aria-hidden="true"
          className={`kf-sky${k === index ? " is-on" : ""}`}
          style={{ background: sunStop(bottle.slug).sky }}
        />
      ))}

      <HollowWord words={names} active={index} className="kf-sig-word" spacing={0.02} cap={0.42} />

      <div className="kf-wrap">
        <div ref={stageRef} className="kf-arc-stage">
          {ellipse ? (
            <svg className="kf-path" viewBox={`0 0 ${box!.w} ${box!.h}`} aria-hidden="true">
              {/* The sun's path above the horizon: the upper half only, so it never crosses the text. */}
              <path
                d={`M${ellipse.cx - ellipse.rx} ${ellipse.cy} A${ellipse.rx} ${ellipse.ry} 0 0 1 ${ellipse.cx + ellipse.rx} ${ellipse.cy}`}
              />
            </svg>
          ) : null}
          <span className="kf-sun" aria-hidden="true" style={{ background: stop.sun }} />

          {bottles.map((bottle, k) => {
            const off = offsets[k]!;
            const abs = Math.abs(off);
            const visible = abs <= 2;
            const vars = {
              "--sd": Math.sin(rad(off * 30)).toFixed(4),
              "--cd": (1 - Math.cos(rad(off * 30))).toFixed(4),
              "--sm": Math.sin(rad(off * 34)).toFixed(4),
              "--cm": (1 - Math.cos(rad(off * 34))).toFixed(4),
              "--sc": off === 0 ? 1 : abs === 1 ? 0.5 : 0.34,
              opacity: visible ? (off === 0 ? 1 : abs === 1 ? 0.9 : 0.55) : 0,
              zIndex: 10 - abs,
              filter: off === 0 ? "none" : "saturate(.75)",
            } as CSSProperties;
            return (
              <div key={bottle.id} className={`kf-sb${jumping[k] ? " is-jump" : ""}`} style={vars} aria-hidden={off !== 0}>
                <button type="button" tabIndex={-1} onClick={() => flow.go(k)} aria-label={interpolate(copy.signature.show, { name: bottle.name })}>
                  <FlowBottleImage bottle={bottle} sizes="(min-width: 900px) 150px, 100px" priority={k === 0} />
                </button>
              </div>
            );
          })}

          {bottles.map((bottle, k) => {
            const off = offsets[k]!;
            const vars = {
              "--sd": Math.sin(rad(off * 30)).toFixed(4),
              "--cd": (1 - Math.cos(rad(off * 30))).toFixed(4),
              "--sm": Math.sin(rad(off * 34)).toFixed(4),
              "--cm": (1 - Math.cos(rad(off * 34))).toFixed(4),
              opacity: Math.abs(off) <= 2 ? 1 : 0,
            } as CSSProperties;
            return <span key={bottle.id} className={`kf-tick${jumping[k] ? " is-jump" : ""}`} style={vars} aria-hidden="true" />;
          })}
        </div>

        <div className="kf-sig-info">
          <div className={`kf-swap${out ? " is-out" : ""}`} aria-live="polite">
            <p className="kf-eyebrow kf-gold-ink">
              {hourWord
                ? interpolate(copy.signature.eyebrow, { name: collectionName, hour: hourWord, n: pad2(shown + 1), total: pad2(n) })
                : interpolate(copy.signature.eyebrowNoHour, { name: collectionName, n: pad2(shown + 1), total: pad2(n) })}
            </p>
            <h2 dir={locale === "ar" ? "ltr" : undefined} className="kf-sig-name">
              {current.name}
            </h2>
            {current.subtitle ? (
              <p dir="auto" className="kf-sub">
                {current.subtitle}
              </p>
            ) : null}
          </div>

          <div className="kf-sig-center">
            <div className="kf-hours" role="tablist" aria-label={copy.signature.choose} style={{ "--n": n } as CSSProperties}>
              {bottles.map((bottle, k) => {
                const hour = sunStop(bottle.slug).hour;
                return (
                  <button key={bottle.id} type="button" role="tab" aria-selected={k === index} onClick={() => flow.go(k)}>
                    <i
                      className="kf-bar"
                      ref={(node) => {
                        barRefs.current[k] = node;
                      }}
                    />
                    {hour ? copy.signature.hours[hour] : pad2(k + 1)}
                    <span>{bottle.name}</span>
                  </button>
                );
              })}
            </div>
            <FlowControls
              className="kf-sig-ctrl"
              paused={flow.paused}
              onPrev={flow.prev}
              onNext={flow.next}
              onToggle={flow.togglePause}
            />
          </div>

          <div className={`kf-sig-buy kf-swap${out ? " is-out" : ""}`}>
            <Pyramid bottle={current} tiers={copy.tiers} />
            <div className="kf-price-row">
              <ProductPrice priceInCents={current.priceInCents} promotion={current.promotion} showPercent className="kf-price" />
              {meta ? <span className="kf-meta-line">{meta}</span> : null}
            </div>
            <div className="kf-row">
              <BagButton productId={current.id} inventory={current.inventory} label={copy.addToBag} className="kf-btn kf-btn-gold" />
              <LocaleLink href={current.href} className="kf-btn kf-btn-line">
                {copy.discover}
              </LocaleLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
