"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Drawing helpers shared by the mist openings (`prompts/mist-openings.md`):
 * the wind of strands (The Trail, The Threshold), the condensation drops
 * (The Hammam, The Threshold) and one canvas loop that only runs while the
 * stage is on screen.
 */

export type Rgb = [number, number, number];

/** `#rrggbb` → `[r, g, b]`. */
export function hexRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Eases a colour toward a target by `k` (0–1) — the 1.6 s tint cross-fade. */
export function easeRgb(from: Rgb, to: Rgb, k: number): Rgb {
  return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
}

export interface Strand {
  /** Offset from the band's centre line, −1 … 1. */
  o: number;
  ph: number;
  a: number;
  w: number;
  al: number;
  sp: number;
}

/** A seeded random (same strands on every render, server or client). */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function makeStrands(count: number, seed = 7): Strand[] {
  const rnd = seeded(seed);
  return Array.from({ length: count }, (_, i) => ({
    o: (i / (count - 1)) * 2 - 1,
    ph: rnd() * 6.28,
    a: 0.5 + rnd(),
    w: 0.4 + rnd() * 0.9,
    al: 0.08 + rnd() * 0.26,
    sp: 0.7 + rnd() * 0.6,
  }));
}

/**
 * A strand's height at `x`: gathered upwind (left), fanning and waving
 * downwind — hair moving in the wind. `t` is the wind's clock.
 */
export function strandY(s: Strand, x: number, width: number, cy: number, band: number, t: number): number {
  const u = Math.max(0, x / width);
  const fan = 0.08 + 0.92 * Math.pow(u, 1.15);
  return (
    cy +
    s.o * band * fan +
    Math.sin(u * 7.5 - t * 1.4 * s.sp + s.ph) * 26 * s.a * u +
    Math.sin(u * 15 - t * 2.3 + s.ph * 1.7) * 7 * u
  );
}

/** Strokes every strand from the left edge to `until` (px). */
export function drawStrands(
  ctx: CanvasRenderingContext2D,
  strands: readonly Strand[],
  width: number,
  until: number,
  cy: number,
  band: number,
  t: number,
  rgb: Rgb,
  gust: number,
) {
  const [r, g, b] = rgb.map(Math.round) as Rgb;
  for (const s of strands) {
    ctx.beginPath();
    let first = true;
    for (let x = -40; x <= until; x += 18) {
      const y = strandY(s, x, width, cy, band, t);
      if (first) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      first = false;
    }
    ctx.lineTo(until, strandY(s, until, width, cy, band, t));
    ctx.strokeStyle = `rgba(${r},${g},${b},${s.al * (1 + gust * 0.6)})`;
    ctx.lineWidth = s.w;
    ctx.stroke();
  }
}

/** One condensation drop on frosted glass: body, shadowed rim, highlight. */
export function drawDrop(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.283);
  ctx.fillStyle = `rgba(255,255,255,${0.5 * a})`;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0.2, 2.6);
  ctx.strokeStyle = `rgba(95,78,52,${0.28 * a})`;
  ctx.lineWidth = Math.max(0.6, r * 0.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, 6.283);
  ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
  ctx.fill();
}

export interface CanvasFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Seconds since the last frame (capped), 0 under reduced motion. */
  dt: number;
  now: number;
  reduced: boolean;
}

/**
 * Runs `draw` every animation frame while `host` is on screen and the tab is
 * visible; the canvas is kept at the host's size × device pixel ratio. Under
 * reduced motion it draws one still frame (again on resize) and never loops.
 */
export function useCanvasLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  hostRef: RefObject<HTMLElement | null>,
  draw: (frame: CanvasFrame) => void,
) {
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let visible = true;
    let frame = 0;
    let last = performance.now();

    const paint = (now: number, dt: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawRef.current({ ctx, width, height, dt, now, reduced });
    };

    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = host.clientWidth;
      height = host.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      paint(performance.now(), 0);
    };

    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      if (visible && !document.hidden) paint(now, dt);
      frame = requestAnimationFrame(tick);
    };

    size();
    const resize = new ResizeObserver(size);
    resize.observe(host);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    seen.observe(host);
    if (!reduced) frame = requestAnimationFrame(tick);
    else void document.fonts?.ready.then(() => paint(performance.now(), 0));

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
    };
  }, [canvasRef, hostRef]);
}
