"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { displayCaps, roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import type { FlowBottle } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * Noir — the eclipse (`prompts/collections-bottle-flow.md`).
 *
 * Black faceted bottles in the dark. A ring of gold light moves behind one,
 * then the other; the unlit bottle stays a silhouette. Slow smoke rises across
 * the stage. On a computer, hovering a bottle moves the light to it.
 */
const SLIDE_MS = 7000;

export default function Eclipse({ bottles, collectionName }: { bottles: FlowBottle[]; collectionName: string }) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow;
  const n = bottles.length;

  const flow = useAutoFlow({ count: n, ms: SLIDE_MS });
  const { index } = flow;
  const { shown, out } = flow;
  const current = bottles[shown]!;
  const names = useMemo(() => bottles.map((bottle) => bottle.name), [bottles]);
  const comma = locale === "ar" ? "، " : ", ";

  const lede = [current.top[1] ?? current.top[0], current.heart[1] ?? current.heart[0], current.base[0]]
    .filter((note): note is string => Boolean(note))
    .join(comma);

  return (
    <section
      {...flow.rootProps}
      className="kf kf-noir"
      aria-roledescription="carousel"
      aria-label={interpolate(copy.noir.label, { name: collectionName, count: n })}
    >
      <Smoke reduced={flow.reduced} />
      <HollowWord words={names} active={index} className="kf-noir-word" spacing={0.02} cap={0.42} />

      <div className="kf-noir-head">
        <p className="kf-eyebrow">{copy.noir.eyebrow}</p>
        <h1 className="kf-noir-title">{collectionName}</h1>
      </div>

      <div className="kf-wrap">
        <div className="kf-duo" role="tablist" aria-label={copy.noir.choose} style={{ "--n": n, "--i": index } as CSSProperties}>
          <span className="kf-corona" aria-hidden="true" />
          {n === 2 ? (
            <span className="kf-divider" aria-hidden="true">
              <span>I · II</span>
            </span>
          ) : null}
          {bottles.map((bottle, k) => (
            <div
              key={bottle.id}
              className={`kf-nb${k === index ? " is-lit" : ""}`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && k !== index) flow.go(k);
              }}
            >
              <button type="button" role="tab" aria-selected={k === index} aria-label={bottle.name} onClick={() => flow.go(k)}>
                <FlowBottleImage bottle={bottle} sizes="(min-width: 900px) 220px, 130px" priority={k === 0} />
              </button>
              <div className="kf-cap">
                <b dir="ltr">{displayCaps(bottle.name)}</b>
                {bottle.subtitle ? <span dir="auto">{bottle.subtitle}</span> : null}
              </div>
            </div>
          ))}
        </div>

        <div className="kf-noir-bar">
          <p className={`kf-lede kf-swap${out ? " is-out" : ""}`} aria-live="polite">
            <span className="kf-eyebrow">
              {roman(shown + 1)} · <span dir="ltr">{current.name}</span>
            </span>
            <br />
            <span dir="auto">
              {lede}
              {lede && current.subtitle ? ". " : ""}
              {current.subtitle}
              {current.subtitle ? "." : ""}
            </span>
          </p>
          <FlowControls paused={flow.paused} onPrev={flow.prev} onNext={flow.next} onToggle={flow.togglePause} />
          <div className={`kf-buy kf-swap${out ? " is-out" : ""}`}>
            <ProductPrice priceInCents={current.priceInCents} promotion={current.promotion} showPercent className="kf-price" />
            <BagButton
              productId={current.id}
              inventory={current.inventory}
              label={interpolate(copy.addNamed, { name: current.name })}
              className="kf-btn kf-btn-gold"
            />
            <LocaleLink href={current.href} className="kf-btn kf-btn-line">
              {copy.discover}
            </LocaleLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Smoke: a few slow, soft plumes on a canvas behind the bottles. Drawn only
 * while the stage is on screen and the tab is visible; never under reduced motion.
 */
function Smoke({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || reduced) return;

    let width = 0;
    let height = 0;
    let plumes: { x: number; y: number; r: number; v: number; d: number }[] = [];
    let seen = true;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plumes = Array.from({ length: 26 }, () => ({
        x: Math.random() * width,
        y: height * (0.5 + Math.random() * 0.6),
        r: 60 + Math.random() * 140,
        v: 0.08 + Math.random() * 0.18,
        d: Math.random() * Math.PI * 2,
      }));
    };
    size();
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const visible = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? true;
    });
    visible.observe(canvas);

    let frame = 0;
    const draw = () => {
      if (seen && !document.hidden) {
        ctx.clearRect(0, 0, width, height);
        for (const p of plumes) {
          p.y -= p.v;
          p.d += 0.003;
          p.x += Math.sin(p.d) * 0.25;
          if (p.y + p.r < 0) {
            p.y = height + p.r;
            p.x = Math.random() * width;
          }
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, "rgba(200,180,140,0.045)");
          g.addColorStop(1, "rgba(200,180,140,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visible.disconnect();
    };
  }, [reduced]);

  return <canvas ref={ref} className="kf-smoke" aria-hidden="true" />;
}
