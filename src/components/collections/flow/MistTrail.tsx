"use client";

import { useCallback, useRef, type CSSProperties } from "react";

import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import { drawStrands, easeRgb, hexRgb, makeStrands, useCanvasLoop, type CanvasFrame, type Rgb } from "./mist-canvas";
import { MistBuy, MistTicks } from "./MistParts";
import type { MistBottle } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * The Trail — Hair Mist's opening (`prompts/mist-openings.md`, mockup
 * `prompts/mist-openings.mockup.html`).
 *
 * A wind of fine strands, like hair moving, crosses the dark room in the
 * active accord's colour: gathered upwind, fanning out and waving downwind.
 * The chosen bottle stands in it and lets off a trail of mist downwind; the
 * others wait small upwind. On change a gust carries the bottle out downwind
 * and the next steps forward. Mirrored on `/ar`.
 *
 * Placement is CSS (`data-slot` 0 = centre, 1–3 = the queue); the leaving
 * bottle fades out downwind, then reappears at the back of the queue without
 * travelling back across the stage (`is-back`).
 */
const SLIDE_MS = 6000;
const STRANDS = makeStrands(84, 11);
const MOTES = 46;

interface WindState {
  rgb: Rgb;
  target: Rgb;
  t: number;
  gust: number;
  index: number;
  motes: { life: number; vy: number; r: number; fresh: boolean }[];
}

function newWind(tint: string): WindState {
  return {
    rgb: hexRgb(tint),
    target: hexRgb(tint),
    t: 0,
    gust: 0,
    index: 0,
    motes: Array.from({ length: MOTES }, (_, i) => ({ life: i / MOTES, vy: 0, r: 1.5, fresh: true })),
  };
}

/**
 * One frame of the wind: the strands across the room, then the mist trail off
 * the active bottle's shoulder, downwind. Mirrored on `/ar`.
 */
function paintWind(
  { ctx, width, dt, reduced }: CanvasFrame,
  w: WindState,
  p: { index: number; tint: string; rtl: boolean; stage: HTMLElement | null; section: HTMLElement | null; glass: Element | null },
) {
  // A new bottle: the wind takes its colour and gusts.
  if (w.index !== p.index) {
    w.index = p.index;
    w.target = hexRgb(p.tint);
    w.gust = 1;
  }
  w.gust *= Math.pow(0.25, dt);
  w.t += dt * (1 + w.gust * 2.6);
  w.rgb = reduced ? w.target : easeRgb(w.rgb, w.target, Math.min(1, dt * 1.6));
  if (!p.stage) return;
  if (p.rtl) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  const small = width < 700;
  const cy = p.stage.offsetTop + p.stage.clientHeight * (small ? 0.5 : 0.46);
  drawStrands(ctx, STRANDS, width, width + 40, cy, small ? 120 : 210, w.t, w.rgb, w.gust);

  if (!p.glass || !p.section) return;
  const g = p.glass.getBoundingClientRect();
  const s = p.section.getBoundingClientRect();
  const ox = p.rtl ? width - (g.left - s.left + g.width * 0.38) : g.left - s.left + g.width * 0.62;
  const oy = g.top - s.top + g.height * 0.1;
  const [r, gr, b] = w.rgb.map(Math.round);
  for (const m of w.motes) {
    m.life += dt * (0.18 + w.gust * 0.3);
    if (m.life >= 1 || m.fresh) {
      if (!m.fresh) m.life = 0;
      m.fresh = false;
      m.vy = (Math.random() - 0.5) * 40;
      m.r = 1 + Math.random() * 2.6;
    }
    const L = m.life;
    const x = ox + L * width * 0.45;
    const y = oy + L * m.vy + Math.sin(L * 9 + m.r) * 12 - L * 30;
    ctx.beginPath();
    ctx.arc(x, y, m.r * (1 + L * 1.6), 0, 6.283);
    ctx.fillStyle = `rgba(${r},${gr},${b},${0.16 * Math.sin(Math.PI * L)})`;
    ctx.fill();
  }
}

export default function MistTrail({ bottles, collectionName }: { bottles: MistBottle[]; collectionName: string }) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow.mists;
  const kind = dict.product.productTypes.HAIR_MIST;
  const n = bottles.length;

  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const onProgress = useCallback((active: number, p: number) => {
    barRefs.current.forEach((bar, k) => {
      if (bar) bar.style.width = k === active ? `${p * 100}%` : "0";
    });
  }, []);
  const flow = useAutoFlow({ count: n, ms: SLIDE_MS, onProgress });
  const { index, shown, out, leaving, previous, rtl } = flow;
  const current = bottles[shown]!;
  const active = bottles[index]!;

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glassRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // The wind's state lives outside React: colour, clock, gust and mist motes.
  const wind = useRef<WindState>(newWind(bottles[0]?.mist.tint ?? "#c8a96a"));
  useCanvasLoop(canvasRef, sectionRef, (frame) =>
    paintWind(frame, wind.current, {
      index,
      tint: active.mist.tint,
      rtl,
      stage: stageRef.current,
      section: sectionRef.current,
      glass: glassRefs.current[index]?.querySelector(".kf-glass") ?? null,
    }),
  );

  return (
    <section
      {...flow.rootProps}
      ref={(node) => {
        sectionRef.current = node;
        flow.rootProps.ref(node);
      }}
      className="kf km-trail"
      style={{ "--accent": active.mist.tint, "--atmos": active.mist.atmos } as CSSProperties}
      aria-roledescription="carousel"
      aria-label={interpolate(copy.label, { name: collectionName, count: n })}
    >
      <canvas ref={canvasRef} className="km-canvas" aria-hidden="true" />
      <HollowWord words={bottles.map((b) => b.name)} active={index} className="km-word" spacing={0.06} cap={0.27} />

      <div className="km-head">
        <p className="kf-eyebrow">{copy.trail.eyebrow}</p>
        <h1 className="km-title" dir="auto">
          {collectionName}
        </h1>
      </div>

      <div ref={stageRef} className="km-trail-stage">
        <span className="km-halo" aria-hidden="true" />
        <span className="km-floor" aria-hidden="true" />
        {bottles.map((bottle, k) => {
          const slot = (((k - index) % n) + n) % n;
          const state = k === leaving ? " is-leaving" : k === previous && leaving === null ? " is-back" : "";
          return (
            <button
              key={bottle.id}
              ref={(node) => {
                glassRefs.current[k] = node;
              }}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              data-slot={Math.min(slot, 3)}
              className={`km-tb${state}`}
              onClick={() => flow.go(k)}
            >
              <FlowBottleImage bottle={bottle} sizes="(min-width: 900px) 140px, 80px" priority={k === 0} alt="" />
            </button>
          );
        })}
      </div>

      <div className="kf-wrap">
        <div className="kf-ro-info">
          <div className={`kf-ro-who km-who kf-swap${out ? " is-out" : ""}`} aria-live="polite">
            <span className="kf-eyebrow">{interpolate(copy.counter, { kind, n: roman(shown + 1), total: roman(n) })}</span>
            <h2 dir={locale === "ar" ? "ltr" : undefined}>{current.name}</h2>
            {current.description ? <p dir="auto">{current.description}</p> : null}
          </div>
          <div className="kf-ro-mid">
            <MistTicks names={bottles.map((b) => b.name)} index={index} label={copy.trail.choose} onPick={flow.go} barRefs={barRefs} />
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
