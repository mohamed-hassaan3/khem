"use client";

import { useCallback, useRef, type CSSProperties } from "react";

import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import { drawDrop, useCanvasLoop, type CanvasFrame } from "./mist-canvas";
import { MistBuy, MistTicks } from "./MistParts";
import type { MistBottle } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * The Hammam — Body Mist's opening (`prompts/mist-openings.md`, mockup
 * `prompts/mist-openings.mockup.html`).
 *
 * Ivory stone under the dome's star-shaped skylights. Each body mist stands
 * behind its own arched pane of steamed glass, in a room of its accord's
 * colour. The chosen pane widens and its frost clears; condensation gathers on
 * the others and now and then a drop runs down. The numeral and the name sit
 * under each arch, in front of the glass.
 *
 * The drops are one canvas over the arches, stored as fractions of each pane so
 * they stretch while the panes resize.
 */
const SLIDE_MS = 6000;
const DROPS_PER_PANE = 70;
/** Where the skylights sit across the dome (x, y as fractions). */
const OCULI: readonly [number, number][] = [
  [0.1, 0.5],
  [0.24, 0.28],
  [0.38, 0.16],
  [0.5, 0.12],
  [0.62, 0.16],
  [0.76, 0.28],
  [0.9, 0.5],
];

interface Drop {
  u: number;
  v: number;
  r: number;
}
interface Runner {
  k: number;
  u: number;
  v: number;
  sp: number;
  trail: [number, number][];
}

function seededDrops(count: number, seed: number): Drop[] {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => {
    const big = rnd() < 0.08;
    return { u: rnd(), v: 0.08 + rnd() * 0.9, r: big ? 3 + rnd() * 2.5 : 0.8 + rnd() * 2 };
  });
}

function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

interface GlassState {
  drops: Drop[][];
  clear: number[];
  runners: Runner[];
  nextRun: number;
}

/**
 * One frame of the glass: each pane's drops (cleared where its frost is wiped),
 * then the runners sliding down the frosted panes, each leaving a trail.
 */
function paintGlass(
  frame: CanvasFrame,
  g: GlassState,
  active: number,
  arches: HTMLElement | null,
  panes: readonly (HTMLElement | null)[],
) {
  const { ctx, dt, now, reduced } = frame;
  if (!arches) return;
  const box = arches.getBoundingClientRect();
  const rects = panes.map((pane) => {
    const r = pane?.getBoundingClientRect();
    return r ? { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height } : null;
  });

  rects.forEach((rect, k) => {
    if (!rect) return;
    const target = k === active ? 1 : 0;
    g.clear[k] = reduced ? target : g.clear[k]! + (target - g.clear[k]!) * Math.min(1, dt * 1.4);
    ctx.save();
    archPath(ctx, rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    for (const d of g.drops[k]!) {
      const dx = (d.u - 0.5) / 0.62;
      const dy = (d.v - 0.56) / 0.58;
      const inside = Math.min(1, Math.sqrt(dx * dx + dy * dy));
      const a = 1 - g.clear[k]! * (1 - Math.pow(inside, 3));
      if (a > 0.04) drawDrop(ctx, rect.x + d.u * rect.w, rect.y + d.v * rect.h, d.r, a);
    }
    ctx.restore();
  });

  if (reduced) return;
  if (now > g.nextRun && rects.length > 1) {
    const others = rects.map((_, k) => k).filter((k) => k !== active);
    const k = others[Math.floor(Math.random() * others.length)]!;
    g.runners.push({ k, u: 0.15 + Math.random() * 0.7, v: 0.25 + Math.random() * 0.2, sp: 0.05 + Math.random() * 0.06, trail: [] });
    g.nextRun = now + 1100 + Math.random() * 1400;
  }
  g.runners = g.runners.filter((run) => run.v < 1.02 && run.k !== active);
  for (const run of g.runners) {
    const rect = rects[run.k];
    if (!rect) continue;
    run.v += run.sp * dt * (0.6 + Math.random() * 0.8);
    run.u += (Math.random() - 0.5) * 0.002;
    run.trail.push([run.u, run.v]);
    if (run.trail.length > 90) run.trail.shift();
    ctx.save();
    archPath(ctx, rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    ctx.beginPath();
    run.trail.forEach(([u, v], i) => {
      const px = rect.x + u * rect.w;
      const py = rect.y + v * rect.h;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.stroke();
    drawDrop(ctx, rect.x + run.u * rect.w, rect.y + run.v * rect.h, 3.2, 1);
    ctx.restore();
  }
}

export default function MistHammam({ bottles, collectionName }: { bottles: MistBottle[]; collectionName: string }) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow.mists;
  const kind = dict.product.productTypes.BODY_MIST;
  const n = bottles.length;

  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const onProgress = useCallback((active: number, p: number) => {
    barRefs.current.forEach((bar, k) => {
      if (bar) bar.style.width = k === active ? `${p * 100}%` : "0";
    });
  }, []);
  const flow = useAutoFlow({ count: n, ms: SLIDE_MS, onProgress });
  const { index, shown, out } = flow;
  const current = bottles[shown]!;
  const active = bottles[index]!;

  const archesRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paneRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const glass = useRef<GlassState>({
    drops: bottles.map((_, k) => seededDrops(DROPS_PER_PANE, 97 + k * 31)),
    clear: bottles.map((_, k): number => (k === 0 ? 1 : 0)),
    runners: [],
    nextRun: 0,
  });
  useCanvasLoop(canvasRef, archesRef, (frame) =>
    paintGlass(frame, glass.current, index, archesRef.current, paneRefs.current),
  );

  return (
    <section
      {...flow.rootProps}
      className="kf km-hammam"
      style={{ "--km-room": active.mist.room } as CSSProperties}
      aria-roledescription="carousel"
      aria-label={interpolate(copy.label, { name: collectionName, count: n })}
    >
      <div className="km-oculi" aria-hidden="true">
        {OCULI.map(([x, y], i) => (
          <svg key={i} viewBox="0 0 10 10" style={{ left: `${x * 100}%`, top: `${y * 100}%`, animationDelay: `${-i * 0.9}s` }}>
            <path d="M5 0l1.2 3.1L9.5 2 7.4 5l2.1 3-3.3-1.1L5 10 3.8 6.9.5 8l2.1-3L.5 2l3.3 1.1z" />
          </svg>
        ))}
      </div>
      <span className="km-shaft" style={{ left: "22%", rotate: "18deg" }} aria-hidden="true" />
      <span className="km-shaft" style={{ left: "52%", rotate: "8deg" }} aria-hidden="true" />
      <span className="km-shaft" style={{ left: "76%", rotate: "-6deg" }} aria-hidden="true" />
      <HollowWord words={bottles.map((b) => b.name)} active={index} className="km-word" spacing={0.06} cap={0.24} />

      <div className="km-head">
        <p className="kf-eyebrow">{copy.hammam.eyebrow}</p>
        <h1 className="km-title" dir="auto">
          {collectionName}
        </h1>
      </div>

      <div className="km-hammam-stage">
        <div ref={archesRef} className="km-arches">
          {bottles.map((bottle, k) => (
            <button
              key={bottle.id}
              ref={(node) => {
                paneRefs.current[k] = node;
              }}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={`km-pane${k === index ? " is-active" : ""}`}
              style={{ "--km-pane": bottle.mist.room } as CSSProperties}
              onClick={() => flow.go(k)}
            >
              <span className="km-pane-room" />
              <FlowBottleImage bottle={bottle} sizes="(min-width: 900px) 120px, 70px" priority={k === 0} alt="" />
              <span className="km-frost" />
              <span className="km-frost km-frost-edge" />
              <span className="km-pane-label">
                {roman(k + 1)}
                <span dir="ltr">{bottle.name}</span>
              </span>
            </button>
          ))}
          <canvas ref={canvasRef} className="km-drops" aria-hidden="true" />
        </div>
        <span className="km-steam" style={{ left: "8%", animationDelay: "-2s" }} aria-hidden="true" />
        <span className="km-steam" style={{ left: "40%", animationDelay: "-7s" }} aria-hidden="true" />
        <span className="km-steam" style={{ left: "68%", animationDelay: "-11s" }} aria-hidden="true" />
      </div>

      <div className="kf-wrap">
        <div className="kf-ro-info">
          <div className={`kf-ro-who km-who kf-swap${out ? " is-out" : ""}`} aria-live="polite">
            <span className="kf-eyebrow">{interpolate(copy.counter, { kind, n: roman(shown + 1), total: roman(n) })}</span>
            <h2 dir={locale === "ar" ? "ltr" : undefined}>{current.name}</h2>
            {current.description ? <p dir="auto">{current.description}</p> : null}
          </div>
          <div className="kf-ro-mid">
            <MistTicks names={bottles.map((b) => b.name)} index={index} label={copy.hammam.choose} onPick={flow.go} barRefs={barRefs} />
            {n > 1 ? <FlowControls paused={flow.paused} onPrev={flow.prev} onNext={flow.next} onToggle={flow.togglePause} /> : null}
          </div>
          <div className={`kf-ro-buy kf-swap${out ? " is-out" : ""}`}>
            <MistBuy bottle={current} />
          </div>
        </div>
      </div>
    </section>
  );
}
