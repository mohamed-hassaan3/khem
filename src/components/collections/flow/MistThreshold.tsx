"use client";

import { useCallback, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronsLeftRight } from "lucide-react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatVolume } from "@/src/lib/format";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";

import { roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import { drawStrands, easeRgb, hexRgb, makeStrands, strandY, useCanvasLoop, type CanvasFrame, type Rgb } from "./mist-canvas";
import { MistTicks } from "./MistParts";
import Pyramid from "./Pyramid";
import type { MistBottle, MistPair } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * The Threshold — Body Care's opening (`prompts/mist-openings.md`, mockup
 * `prompts/mist-openings.mockup.html`).
 *
 * The Trail and the Hammam share one stage, divided by a seam of light: the
 * dark room on the left holds the accord's hair mist, the ivory stone on the
 * right its body mist in an arched pane. The hair strands blow across the dark
 * side and break into mist drops as they cross the seam. The seam is a slider
 * (drag, or ←/→ on its handle) that gives more room to one side; untouched, it
 * breathes very slightly. The two sides are clipped by `--km-seam`.
 */
const SLIDE_MS = 6000;
const STRANDS = makeStrands(70, 23);
const MOTES = 120;
const MIN = 0.22;
const MAX = 0.78;

interface SeamState {
  seam: number;
  touched: boolean;
  dragging: boolean;
  rgb: Rgb;
  target: Rgb;
  t: number;
  gust: number;
  index: number;
  motes: { life: number; s: number; r: number; vy: number; reach: number }[];
}

function newSeam(tint: string): SeamState {
  return {
    seam: 0.5,
    touched: false,
    dragging: false,
    rgb: hexRgb(tint),
    target: hexRgb(tint),
    t: 0,
    gust: 0,
    index: 0,
    motes: Array.from({ length: MOTES }, (_, i) => ({
      life: i / MOTES,
      s: (i * 37) % STRANDS.length,
      r: 0.8 + ((i * 13) % 24) / 10,
      vy: ((i * 29) % 70) - 35,
      reach: 0.5 + ((i * 7) % 50) / 100,
    })),
  };
}

/**
 * One frame of the Threshold: the strands across the dark side up to the seam,
 * then the drops they break into, rising over the stone.
 */
function paintSeam(frame: CanvasFrame, s: SeamState, p: { index: number; tint: string; setSeam: (v: number) => void }) {
  const { ctx, width, height, dt, now, reduced } = frame;
  // A new accord: the strands take its colour and gust.
  if (s.index !== p.index) {
    s.index = p.index;
    s.target = hexRgb(p.tint);
    s.gust = 1;
  }
  if (!s.touched && !reduced) p.setSeam(0.5 + Math.sin(now / 2600) * 0.018);
  s.gust *= Math.pow(0.25, dt);
  s.t += dt * (1 + s.gust * 2.6);
  s.rgb = reduced ? s.target : easeRgb(s.rgb, s.target, Math.min(1, dt * 1.6));
  const small = width < 700;
  const cy = height * (small ? 0.5 : 0.47);
  const band = small ? 110 : 190;
  const sx = s.seam * width;
  drawStrands(ctx, STRANDS, width, sx, cy, band, s.t, s.rgb, s.gust);
  for (const m of s.motes) {
    m.life += dt * (0.16 + s.gust * 0.25);
    if (m.life >= 1) {
      m.life = 0;
      m.s = Math.floor(Math.random() * STRANDS.length);
    }
    const L = m.life;
    const x = sx + 4 + L * (width - sx) * m.reach;
    const y = strandY(STRANDS[m.s]!, sx, width, cy, band, s.t) + L * m.vy - L * 60 + Math.sin(L * 7 + m.r) * 10;
    const a = Math.sin(Math.PI * Math.min(1, L * 1.15));
    const rr = m.r * (1 + L * 0.8);
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, 6.283);
    ctx.fillStyle = `rgba(255,255,255,${0.75 * a})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, rr, 0.2, 2.6);
    ctx.strokeStyle = `rgba(95,78,52,${0.3 * a})`;
    ctx.lineWidth = Math.max(0.5, rr * 0.35);
    ctx.stroke();
  }
}

export default function MistThreshold({ pairs, collectionName }: { pairs: MistPair[]; collectionName: string }) {
  const dict = useDictionary();
  const locale = useLocale();
  const copy = dict.collectionsFlow.mists;
  const flowCopy = dict.collectionsFlow;
  const n = pairs.length;

  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const onProgress = useCallback((active: number, p: number) => {
    barRefs.current.forEach((bar, k) => {
      if (bar) bar.style.width = k === active ? `${p * 100}%` : "0";
    });
  }, []);
  const flow = useAutoFlow({ count: n, ms: SLIDE_MS, onProgress });
  const { index, shown, out } = flow;
  const current = pairs[shown]!;
  const active = pairs[index]!;

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);

  const state = useRef<SeamState>(newSeam(pairs[0]?.hair.mist.tint ?? "#c8a96a"));

  const setSeam = useCallback(
    (value: number) => {
      const s = state.current;
      s.seam = Math.min(MAX, Math.max(MIN, value));
      sectionRef.current?.style.setProperty("--km-seam", `${(s.seam * 100).toFixed(2)}%`);
      const handle = handleRef.current;
      if (handle) {
        const pct = Math.round(s.seam * 100);
        handle.setAttribute("aria-valuenow", String(pct));
        handle.setAttribute(
          "aria-valuetext",
          pct < 45 ? copy.threshold.moreSkin : pct > 55 ? copy.threshold.moreHair : copy.threshold.even,
        );
      }
    },
    [copy.threshold],
  );

  useCanvasLoop(canvasRef, stageRef, (frame) =>
    paintSeam(frame, state.current, { index, tint: active.hair.mist.tint, setSeam }),
  );

  const fromPointer = (event: PointerEvent) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    setSeam((event.clientX - r.left) / r.width);
  };
  const onHandleDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    state.current.dragging = true;
    state.current.touched = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onHandleMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (state.current.dragging) fromPointer(event);
  };
  const onHandleUp = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    state.current.dragging = false;
  };
  const onHandleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.stopPropagation();
    event.preventDefault();
    state.current.touched = true;
    setSeam(state.current.seam + (event.key === "ArrowRight" ? 0.03 : -0.03));
  };

  const names = pairs.map((pair) => pair.name);
  const buyRow = (bottle: MistBottle, kind: string) => (
    <div className="km-pb">
      <span className="km-pb-k">
        {kind}
        {bottle.volumeMl ? <small>{formatVolume(bottle.volumeMl)}</small> : null}
      </span>
      <ProductPrice priceInCents={bottle.priceInCents} promotion={bottle.promotion} showPercent className="kf-price" />
      <BagButton productId={bottle.id} inventory={bottle.inventory} label={flowCopy.addToBag} className="kf-btn kf-btn-gold" />
      <LocaleLink href={bottle.href} className="km-pb-link" aria-label={`${flowCopy.discover} · ${bottle.name} ${kind}`}>
        {flowCopy.discover}
      </LocaleLink>
    </div>
  );

  return (
    <section
      {...flow.rootProps}
      ref={(node) => {
        sectionRef.current = node;
        flow.rootProps.ref(node);
      }}
      className="kf km-threshold"
      style={
        {
          "--km-seam": "50%",
          "--accent": active.hair.mist.tint,
          "--atmos": active.hair.mist.atmos,
          "--km-room": active.body.mist.room,
        } as CSSProperties
      }
      aria-roledescription="carousel"
      aria-label={interpolate(copy.threshold.label, { name: collectionName, count: n })}
    >
      <div ref={stageRef} className="km-th-stage" dir="ltr">
        <div className="km-side km-dark" aria-hidden="true">
          <HollowWord words={names} active={index} className="km-word" spacing={0.06} cap={0.3} />
          <span className="km-th-halo" />
          <span className="km-th-floor" />
        </div>
        <div className="km-side km-light" aria-hidden="true">
          <HollowWord words={names} active={index} className="km-word" spacing={0.06} cap={0.3} />
          <span className="km-th-arch" />
          <span className="km-steam" style={{ left: "58%", animationDelay: "-3s" }} />
          <span className="km-steam" style={{ left: "76%", animationDelay: "-9s" }} />
        </div>
        <canvas ref={canvasRef} className="km-canvas" aria-hidden="true" />
        {pairs.map((pair, k) => (
          <div key={pair.accord} className={`km-th-pair${k === index ? " is-on" : ""}`} aria-hidden="true">
            <span className="km-th-b km-th-hair">
              <FlowBottleImage bottle={pair.hair} sizes="(min-width: 900px) 130px, 70px" priority={k === 0} alt="" />
            </span>
            <span className="km-th-b km-th-body">
              <FlowBottleImage bottle={pair.body} sizes="(min-width: 900px) 130px, 70px" priority={k === 0} alt="" />
            </span>
          </div>
        ))}
        <span className="km-seam" aria-hidden="true" />
        <button
          ref={handleRef}
          type="button"
          role="slider"
          className="km-handle"
          aria-label={copy.threshold.seam}
          aria-orientation="horizontal"
          aria-valuemin={MIN * 100}
          aria-valuemax={MAX * 100}
          aria-valuenow={50}
          aria-valuetext={copy.threshold.even}
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          onKeyDown={onHandleKey}
        >
          <ChevronsLeftRight strokeWidth={1.25} aria-hidden="true" />
        </button>
        <span className="km-tag km-tag-hair" dir="auto">
          {copy.threshold.hair}
        </span>
        <span className="km-tag km-tag-body" dir="auto">
          {copy.threshold.skin}
        </span>
        <div className="km-head km-th-head">
          <p className="kf-eyebrow">{copy.threshold.eyebrow}</p>
          <h1 className="km-title" dir="auto">
            {collectionName}
          </h1>
        </div>
      </div>

      <div className="km-th-info">
        <div className="kf-wrap">
          <div className="kf-ro-info">
            <div className={`kf-ro-who kf-swap${out ? " is-out" : ""}`} aria-live="polite">
              <span className="kf-eyebrow">{interpolate(copy.threshold.counter, { n: roman(shown + 1), total: roman(n) })}</span>
              <h2 dir={locale === "ar" ? "ltr" : undefined}>{current.name}</h2>
              <div className="km-th-pyr">
                <Pyramid bottle={current.hair} tiers={flowCopy.tiers} />
              </div>
            </div>
            <div className="kf-ro-mid">
              <MistTicks names={names} index={index} label={copy.threshold.choose} onPick={flow.go} barRefs={barRefs} />
              {n > 1 ? <FlowControls paused={flow.paused} onPrev={flow.prev} onNext={flow.next} onToggle={flow.togglePause} /> : null}
            </div>
            <div className={`kf-ro-buy km-pairbuy kf-swap${out ? " is-out" : ""}`}>
              {buyRow(current.hair, dict.product.productTypes.HAIR_MIST)}
              {buyRow(current.body, dict.product.productTypes.BODY_MIST)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
