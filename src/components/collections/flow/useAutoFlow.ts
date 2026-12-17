"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { useDir } from "@/src/providers/i18n-provider";

/**
 * The one auto-flow engine behind every collection hero
 * (`prompts/collections-bottle-flow.md` — the mockup's `Flow` class).
 *
 * - advances every `ms`, and reports progress 0 → 1 each frame through
 *   `onProgress`, which writes straight to the progress bars (no re-render);
 * - holds while a mouse is over the stage or focus is inside it;
 * - stops when less than 35 % of the stage is on screen or the tab is hidden;
 * - never runs under `prefers-reduced-motion` — the page is then a still you
 *   step through;
 * - pause is always visible (WCAG 2.2.2); ←/→ and a swipe step, mirrored on
 *   `/ar`.
 */
export interface AutoFlowOptions {
  count: number;
  ms: number;
  onProgress?: (index: number, progress: number) => void;
}

export function useAutoFlow({ count, ms, onProgress }: AutoFlowOptions) {
  const rtl = useDir() === "rtl";
  const rootRef = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [paused, setPausedState] = useState(false);
  const [reduced, setReduced] = useState(false);
  /** The house that is leaving, for the length of its exit (900 ms). */
  const [leaving, setLeaving] = useState<number | null>(null);
  /** The text on screen lags the stage: it fades out, changes, fades in (380 ms). */
  const [shown, setShown] = useState(0);
  const [out, setOut] = useState(false);
  const timers = useRef<{ leave?: number; swap?: number }>({});
  const reducedRef = useRef(false);

  const live = useRef({ index: 0, t: 0, held: false, seen: true, paused: false });
  const progressRef = useRef(onProgress);
  useEffect(() => {
    progressRef.current = onProgress;
  }, [onProgress]);

  const go = useCallback(
    (next: number) => {
      if (count < 1) return;
      const wrapped = ((next % count) + count) % count;
      const from = live.current.index;
      live.current.t = 0;
      if (wrapped === from) return;
      live.current.index = wrapped;
      setPrevious(from);
      setIndex(wrapped);

      window.clearTimeout(timers.current.leave);
      setLeaving(from);
      timers.current.leave = window.setTimeout(() => setLeaving(null), 900);

      window.clearTimeout(timers.current.swap);
      if (reducedRef.current) {
        setShown(wrapped);
        setOut(false);
      } else {
        setOut(true);
        timers.current.swap = window.setTimeout(() => {
          setShown(live.current.index);
          setOut(false);
        }, 380);
      }
    },
    [count],
  );

  const setPaused = useCallback((value: boolean) => {
    live.current.paused = value;
    setPausedState(value);
  }, []);

  // Reduced motion: start (and stay) paused; the controls still step.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      reducedRef.current = query.matches;
      setReduced(query.matches);
      if (query.matches) setPaused(true);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [setPaused]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      window.clearTimeout(pending.leave);
      window.clearTimeout(pending.swap);
    };
  }, []);

  // Off-screen: stop.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        live.current.seen = entry?.isIntersecting ?? true;
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // The clock.
  useEffect(() => {
    if (count < 2) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const s = live.current;
      const running = !s.paused && !s.held && s.seen && !document.hidden;
      if (running) {
        s.t += dt;
        if (s.t >= ms) go(s.index + 1);
      }
      progressRef.current?.(s.index, Math.min(s.t / ms, 1));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [count, ms, go]);

  const swipeFrom = useRef<number | null>(null);

  const rootProps = {
    ref: (node: HTMLElement | null) => {
      rootRef.current = node;
    },
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === "mouse") live.current.held = true;
    },
    onPointerLeave: () => {
      live.current.held = false;
    },
    onFocus: () => {
      live.current.held = true;
    },
    onBlur: (event: FocusEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) live.current.held = false;
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const forward = (event.key === "ArrowRight") !== rtl;
      go(live.current.index + (forward ? 1 : -1));
    },
    onPointerDown: (event: PointerEvent) => {
      swipeFrom.current = event.clientX;
    },
    onPointerUp: (event: PointerEvent) => {
      const from = swipeFrom.current;
      swipeFrom.current = null;
      if (from === null) return;
      const dx = event.clientX - from;
      if (Math.abs(dx) <= 50) return;
      const forward = dx < 0 !== rtl;
      go(live.current.index + (forward ? 1 : -1));
    },
  };

  return {
    index,
    previous,
    leaving,
    shown,
    out,
    paused,
    reduced,
    rtl,
    go,
    next: () => go(live.current.index + 1),
    prev: () => go(live.current.index - 1),
    togglePause: () => setPaused(!live.current.paused),
    rootProps,
  };
}
