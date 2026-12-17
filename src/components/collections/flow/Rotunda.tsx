"use client";

import { useCallback, useEffect, useRef, type CSSProperties } from "react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import Pyramid from "./Pyramid";
import type { FlowBottle } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * The Rotunda — the opening of any fragrance collection without one of its
 * own (`prompts/collections-rotunda.md`, mockup `collections-rotunda.mockup.html`).
 *
 * The bottles stand in a slowly turning ring seen in perspective; the front one
 * stands in a beam and a pool of its own light (`look.light`), the others
 * recede — smaller and darker the further back. The room takes the house's
 * atmosphere colour. The collection's name is the hollow word behind.
 *
 * The ring is placed per frame (an eased tween toward the target angle, always
 * the short way round); under reduced motion it jumps.
 */
const SLIDE_MS = 6000;

export default function Rotunda({
  bottles,
  collectionName,
  atmosphere,
}: {
  bottles: FlowBottle[];
  collectionName: string;
  /** Validated `#rrggbb` (house override, else the designed bronze). */
  atmosphere: string;
}) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow;
  const n = bottles.length;

  const tickRefs = useRef<(HTMLElement | null)[]>([]);
  const onProgress = useCallback((active: number, p: number) => {
    tickRefs.current.forEach((bar, k) => {
      if (bar) bar.style.width = k === active ? `${p * 100}%` : "0";
    });
  }, []);

  const flow = useAutoFlow({ count: n, ms: SLIDE_MS, onProgress });
  const { index, shown, out, rtl, reduced } = flow;
  const current = bottles[shown]!;
  const active = bottles[index]!;

  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ring = useRef({ angle: 0, target: 0, index: 0 });

  // The target follows the active bottle, turning the short way round.
  useEffect(() => {
    const r = ring.current;
    if (n < 1 || index === r.index) return;
    let d = (((index - r.index) % n) + n) % n;
    if (d > n / 2) d -= n;
    r.index = index;
    r.target += d * (360 / n);
  }, [index, n]);

  // Placement: every frame the angle moves toward the target; bottles follow.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || n < 1) return;
    let frame = 0;
    let lastWidth = -1;

    const place = () => {
      const w = stage.clientWidth;
      const small = w < 700;
      const R = Math.min(w * (small ? 0.36 : 0.34), 90 + n * (small ? 30 : 60));
      const sink = small ? 2.4 : 1.5;
      const step = 360 / n;
      const dir = rtl ? -1 : 1;
      itemRefs.current.forEach((el, k) => {
        if (!el) return;
        const phi = ((k * step - ring.current.angle) * Math.PI) / 180;
        const x = Math.sin(phi) * R * dir;
        const z = (Math.cos(phi) - 1) * R * sink;
        const depth = ((Math.cos(phi) + 1) / 2) ** 1.6;
        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), 0, ${z.toFixed(1)}px)`;
        el.style.zIndex = String(Math.round(depth * 100));
        el.style.setProperty("--depth-b", (0.14 + depth * 0.86).toFixed(3));
        el.style.setProperty("--depth-s", (0.3 + depth * 0.7).toFixed(3));
      });
    };

    const tick = () => {
      const r = ring.current;
      const gap = r.target - r.angle;
      const moving = Math.abs(gap) > 0.05;
      if (moving) r.angle = reduced ? r.target : r.angle + gap * 0.075;
      else r.angle = r.target;
      const width = stage.clientWidth;
      if (moving || width !== lastWidth) {
        lastWidth = width;
        place();
      }
      frame = requestAnimationFrame(tick);
    };
    place();
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [n, rtl, reduced]);

  return (
    <section
      {...flow.rootProps}
      className="kf kf-ro"
      style={{ "--atmos": atmosphere, "--accent": active.look.light } as CSSProperties}
      aria-roledescription="carousel"
      aria-label={interpolate(copy.rotunda.label, { name: collectionName, count: n })}
    >
      <HollowWord words={[collectionName]} active={0} className="kf-ro-word" spacing={0.06} cap={0.115} />

      <div className="kf-ro-head">
        <p className="kf-eyebrow">{copy.rotunda.eyebrow}</p>
        <h1 className="kf-ro-title" dir="auto">
          {collectionName}
        </h1>
      </div>

      <div ref={stageRef} className="kf-ro-stage">
        <span className="kf-ro-floor" aria-hidden="true" />
        <span className="kf-ro-beam" aria-hidden="true" />
        <span className="kf-ro-pool" aria-hidden="true" />
        <div className="kf-ro-ring">
          {bottles.map((bottle, k) => (
            <button
              key={bottle.id}
              ref={(node) => {
                itemRefs.current[k] = node;
              }}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={`kf-ro-b${k === index ? " is-front" : ""}`}
              onClick={() => flow.go(k)}
            >
              <FlowBottleImage bottle={bottle} sizes="(min-width: 900px) 160px, 100px" priority={k === 0} alt="" />
              <span className="kf-ro-plinth" />
            </button>
          ))}
        </div>
      </div>

      <div className="kf-wrap">
        <div className="kf-ro-info">
          <div className={`kf-ro-who kf-swap${out ? " is-out" : ""}`} aria-live="polite">
            <span className="kf-eyebrow">
              {interpolate(copy.rotunda.counter, { n: roman(shown + 1), total: roman(n), name: collectionName })}
            </span>
            <h2 dir={locale === "ar" ? "ltr" : undefined}>{current.name}</h2>
            {current.subtitle ? <p dir="auto">{current.subtitle}</p> : null}
          </div>

          <div className="kf-ro-mid">
            {n > 1 ? (
              <div className="kf-ro-ticks" role="tablist" aria-label={copy.rotunda.choose}>
                {bottles.map((bottle, k) => (
                  <button
                    key={bottle.id}
                    type="button"
                    role="tab"
                    aria-selected={k === index}
                    aria-label={bottle.name}
                    onClick={() => flow.go(k)}
                  >
                    <i
                      ref={(node) => {
                        tickRefs.current[k] = node;
                      }}
                    />
                  </button>
                ))}
              </div>
            ) : null}
            {n > 1 ? (
              <FlowControls paused={flow.paused} onPrev={flow.prev} onNext={flow.next} onToggle={flow.togglePause} />
            ) : null}
          </div>

          <div className={`kf-ro-buy kf-swap${out ? " is-out" : ""}`}>
            <Pyramid bottle={current} tiers={copy.tiers} />
            <div className="kf-row">
              <ProductPrice priceInCents={current.priceInCents} promotion={current.promotion} showPercent className="kf-price" />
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
