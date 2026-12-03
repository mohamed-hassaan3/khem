"use client";

import {
  Children,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/*
 * The Gallery home page's section-by-section scroll — each section is one
 * full-screen photograph, and one gesture slides the next up *over* it while
 * it holds still underneath: the "slide-over" full-page scroll of houses like
 * Xerjoff (prompts/home-page-gallery-style.md). Moved here from the Editorial
 * style it was first built for (prompts/home-page-style-switch.md, Part D),
 * whose gesture handling is unchanged.
 *
 * Three parts:
 *
 * - **The cover** is `position: sticky`. Every panel pins as it reaches the top
 *   and the next, later in the document, paints over it on its way up.
 * - **One gesture, one section.** A wheel flick, a vertical swipe, or
 *   ↓ / ↑ / Page Down / Page Up / Space travels to the next panel and settles —
 *   a one-second ease-out, no spring. The trackpad's momentum after a flick is
 *   ignored, so one flick is one section, not three.
 * - **Where you are.** The panel on screen carries `data-in` (its copy fades
 *   up once, by CSS — see `GalleryPanel`), and a rail on the reading edge
 *   counts the sections and jumps to any of them.
 *
 * Nothing reads layout on every frame: the scroll listener is throttled to one
 * `scrollY` read per animation frame against offsets measured on resize, and
 * only `transform`/`opacity` animate. `will-change` is set on the travelling
 * panel alone and dropped when it lands.
 *
 * Left alone, so the browser handles them as always: horizontal swipes,
 * anything inside a form field, a dialog or a menu, Tab focus,
 * find-in-page and links, and the footer below the last section. And — the
 * bug this rule fixes — every gesture while an overlay has locked the page,
 * and every gesture inside something that scrolls by itself (the phone menu
 * drawer's list), until that reaches its own end.
 *
 * Off — a plain scrolling page — for visitors who ask their device for less
 * motion, and before hydration, so the first paint is never the stacked
 * layout's. The rail and `data-in` still work then; only the travel is off.
 */

/**
 * An ease-out (quartic): quick to leave, long and quiet to land, no overshoot.
 * Gentler than the house's expo curve so the slide-over itself is seen.
 */
function ease(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(1 - t, 4);
}

const TRAVEL_MS = 1000;
/** A wheel stream with gaps shorter than this is one gesture's momentum. */
const GESTURE_GAP_MS = 220;
/** How far a finger travels before a swipe counts. */
const SWIPE_PX = 40;

/** Whether an event started somewhere that owns its own scrolling. */
function isExempt(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], [role="menu"], [data-stack-exempt]',
    ) !== null
  );
}

/**
 * Whether an open overlay has locked the page — the menu drawer, search, the
 * bag, a popup. They all lock it the same way, with `overflow: hidden` on
 * `<html>` or `<body>`, and while it is locked every gesture belongs to the
 * overlay. (`scrollTo` still moves a locked page, so without this check a
 * swipe in the menu slid the page behind it and the menu itself froze.)
 */
function pageLocked(): boolean {
  return [document.documentElement, document.body].some((element) => {
    const inline = element.style.overflow || element.style.overflowY;
    return inline === "hidden" || getComputedStyle(element).overflowY === "hidden";
  });
}

/**
 * Whether something between the gesture's target and the page scrolls by
 * itself in that direction — a long list inside a section, say. It keeps the
 * gesture until it reaches its own end.
 */
function scrollsItself(target: Element, boundary: Element, direction: 1 | -1): boolean {
  for (let node: Element | null = target; node && node !== boundary; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY !== "auto" && overflowY !== "scroll") continue;
    if (node.scrollHeight <= node.clientHeight + 1) continue;
    const atEnd =
      direction === 1
        ? node.scrollTop + node.clientHeight >= node.scrollHeight - 1
        : node.scrollTop <= 0;
    if (!atEnd) return true;
  }
  return false;
}

/** "3" → "03". Western digits in both languages, like the craft numbers. */
function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export default function SlideStack({
  children,
  labels,
  railLabel,
  light = [],
}: {
  children: ReactNode;
  /** One short name per panel, in order — the rail's tick labels. */
  labels: readonly string[];
  /** The rail's accessible name, e.g. "Sections". */
  railLabel: string;
  /** Per panel: a bright photograph, so the rail switches to ink over it. */
  light?: readonly boolean[];
}) {
  const panels = Children.toArray(children);
  const count = panels.length;
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [on, setOn] = useState(false);
  const [current, setCurrent] = useState(0);
  /** The furthest panel reached — its copy, and every one before it, has landed. */
  const [reached, setReached] = useState(0);
  const [pastEnd, setPastEnd] = useState(false);
  const onLight = light[current] === true;
  /** Absolute scroll position of each panel's top, then of the footer. */
  const starts = useRef<number[]>([]);
  /** Set by the gesture effect; lets the rail use the same travel. */
  const travelTo = useRef<((target: number) => void) | null>(null);

  // Whether to stack at all — and following the setting if it changes.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOn(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  /** Which panel is on screen, from one `scrollY` read. */
  const locate = useCallback(() => {
    const list = starts.current;
    if (list.length === 0) return;
    const y = window.scrollY + window.innerHeight * 0.5;
    let index = 0;
    for (let i = 0; i < count; i += 1) {
      if ((list[i] ?? Infinity) <= y) index = i;
    }
    setCurrent(index);
    setReached((value) => Math.max(value, index));
    setPastEnd(window.scrollY > (list[count] ?? Infinity) - window.innerHeight * 0.5);
  }, [count]);

  /*
   * Only the panel on screen plays its film. A covered panel is still "in the
   * viewport" (it is pinned underneath), so an IntersectionObserver would keep
   * its film decoding unseen. A film whose loader has not set a `src` yet is
   * left alone — it starts itself.
   */
  useEffect(() => {
    panelRefs.current.slice(0, count).forEach((panel, index) => {
      for (const video of panel?.querySelectorAll("video") ?? []) {
        if (index !== current) video.pause();
        else if (video.getAttribute("src")) void video.play().catch(() => undefined);
      }
    });
  }, [current, count]);

  // Measure where each panel starts.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const top = container.getBoundingClientRect().top + window.scrollY;
      const next: number[] = [];
      let offset = top;
      for (const item of panelRefs.current.slice(0, count)) {
        next.push(offset);
        offset += item?.offsetHeight ?? 0;
      }
      next.push(offset);
      starts.current = next;
      locate();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [count, locate]);

  // Follow the scroll — one read per frame, nothing written to layout.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        locate();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [locate]);

  // The gestures.
  useEffect(() => {
    if (!on) {
      travelTo.current = (target) => window.scrollTo({ top: target, behavior: "instant" });
      return;
    }

    let travelling = false;
    let frame = 0;
    let lastWheel = 0;
    /** Set when a gesture has been spent; cleared by a pause in the stream. */
    let spent = false;
    let touchStart: { x: number; y: number } | null = null;

    const last = () => starts.current[starts.current.length - 1] ?? 0;

    /*
     * Whether a gesture is the stack's to take at all.
     *
     * Not while an overlay has locked the page (the menu drawer, search, the
     * bag), not inside a form field or a dialog, and not inside anything that
     * scrolls by itself in that direction (the drawer's list, a long menu) —
     * that is what lets the menu scroll. Everything else is the page's, the
     * header bar included: a cursor resting on the header still moves a
     * section, as it would scroll an ordinary page.
     */
    const claims = (target: EventTarget | null, direction: 1 | -1): boolean => {
      if (pageLocked() || isExempt(target)) return false;
      if (!(target instanceof Element)) return true;
      return !scrollsItself(target, document.documentElement, direction);
    };

    /** Whether the stack, not the browser, should handle a move this way. */
    const owns = (direction: 1 | -1) => {
      const y = window.scrollY;
      return direction === 1 ? y < last() - 2 : y > 2 && y <= last() + 2;
    };

    const go = (target: number) => {
      if (pageLocked()) return;
      const from = window.scrollY;
      if (Math.abs(target - from) < 2) return;
      cancelAnimationFrame(frame);
      travelling = true;

      // The arriving panel is the only one that gets a compositor layer.
      const arriving = starts.current.findIndex((start) => Math.abs(start - target) < 2);
      const layer = arriving >= 0 ? panelRefs.current[arriving] : null;
      if (layer) layer.style.willChange = "transform";

      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / TRAVEL_MS);
        window.scrollTo({ top: from + (target - from) * ease(t), behavior: "instant" });
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          travelling = false;
          if (layer) layer.style.willChange = "";
        }
      };
      frame = requestAnimationFrame(step);
    };
    travelTo.current = go;

    const travel = (direction: 1 | -1) => {
      const y = window.scrollY;
      const list = starts.current;
      const target =
        direction === 1
          ? list.find((stop) => stop > y + 2)
          : [...list].reverse().find((stop) => stop < y - 2);
      if (target !== undefined) go(target);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const direction = event.deltaY > 0 ? 1 : -1;
      if (event.deltaY === 0 || !owns(direction) || !claims(event.target, direction)) return;

      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel > GESTURE_GAP_MS) spent = false;
      lastWheel = now;

      if (travelling || spent) return;
      spent = true;
      travel(direction);
    };

    let touchTarget: EventTarget | null = null;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || pageLocked() || isExempt(event.target)) {
        touchStart = null;
        return;
      }
      const touch = event.touches[0];
      touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
      touchTarget = event.target;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!touchStart) return;
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      // A sideways swipe belongs to whatever is under it.
      if (Math.abs(dx) > Math.abs(dy)) {
        touchStart = null;
        return;
      }
      const direction = dy < 0 ? 1 : -1;
      if (!owns(direction) || !claims(touchTarget, direction)) {
        // Not ours — let the menu, drawer or list under the finger scroll.
        touchStart = null;
        return;
      }
      event.preventDefault();
      if (travelling || Math.abs(dy) < SWIPE_PX) return;
      touchStart = null;
      travel(direction);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const down = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey);
      const up = ["ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey);
      if (!down && !up) return;
      // A focused button or link keeps Space for itself.
      if (event.key === " " && event.target instanceof Element && event.target.closest("a, button")) return;
      const direction = down ? 1 : -1;
      // Focus in the header, a menu or an overlay keeps its keys.
      if (!owns(direction) || !claims(event.target, direction)) return;
      event.preventDefault();
      if (!travelling) travel(direction);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      travelTo.current = null;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [on]);

  return (
    <>
      <div ref={containerRef} className="relative" data-stack={on ? "on" : "off"}>
        {panels.map((panel, index) => (
          <div
            key={index}
            ref={(node) => {
              panelRefs.current[index] = node;
            }}
            data-panel=""
            data-in={index <= reached ? "" : undefined}
            className={
              on
                ? `sticky top-0 ${
                    index === 0
                      ? ""
                      : // A soft dark shadow on the leading edge, so the slide-over
                        // reads as one photograph arriving over another.
                        "shadow-[0_-30px_60px_-20px_rgba(0,0,0,0.55)]"
                  }`
                : undefined
            }
          >
            {panel}
          </div>
        ))}
      </div>

      {/* The rail: a tick per section on the reading edge, and a counter. */}
      {count > 1 ? (
        <nav
          aria-label={railLabel}
          className={`fixed end-[max(16px,calc(env(safe-area-inset-right,0px)+12px))] bottom-[max(18px,calc(env(safe-area-inset-bottom,0px)+14px))] z-40 grid justify-items-end gap-3.5 transition-opacity duration-500 ease-luxury-bezier lg:top-1/2 lg:bottom-auto lg:-translate-y-1/2 ${
            pastEnd ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <ol className="group/rail m-0 hidden list-none justify-items-end gap-1 p-0 lg:grid">
            {labels.map((label, index) => (
              <li key={`${label}-${index}`}>
                <button
                  type="button"
                  aria-current={index === current ? "true" : undefined}
                  onClick={() => travelTo.current?.(starts.current[index] ?? 0)}
                  className={`group/tick flex min-h-6 cursor-pointer items-center justify-end gap-3 border-0 bg-transparent py-1.5 font-heading text-[10px] uppercase tracking-[0.24em] transition-colors duration-500 ${onLight ? "text-ink" : "text-ivory"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft`}
                >
                  <span className="translate-x-1.5 opacity-0 transition-[opacity,transform] duration-300 ease-luxury-bezier [text-shadow:0_1px_8px_rgb(0_0_0/0.6)] group-hover/rail:translate-x-0 group-hover/rail:opacity-90 group-focus-visible/tick:translate-x-0 group-focus-visible/tick:opacity-90 rtl:-translate-x-1.5">
                    {label}
                  </span>
                  <i
                    aria-hidden="true"
                    className={`block h-px transition-[width,background-color] duration-500 ease-luxury-bezier ${
                      index === current
                        ? `w-8.5 ${onLight ? "bg-gold-deep" : "bg-gold-soft"}`
                        : `w-3.5 ${onLight ? "bg-ink/45" : "bg-ivory/50"}`
                    }`}
                  />
                </button>
              </li>
            ))}
          </ol>
          <p
            aria-hidden="true"
            className={`m-0 font-heading text-[11px] tracking-[0.2em] tabular-nums transition-colors duration-500 ${
              onLight ? "text-ink" : "text-ivory [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]"
            }`}
            dir="ltr"
          >
            <span className={onLight ? "text-gold-deep" : "text-gold-soft"}>{pad(current + 1)}</span> / {pad(count)}
          </p>
        </nav>
      ) : null}
    </>
  );
}
