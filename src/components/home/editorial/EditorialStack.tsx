"use client";

import {
  Children,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/*
 * The Editorial home page's section-by-section scroll — each section fills the
 * screen, and one gesture slides the next one up *over* it while it holds still
 * underneath: the "slide-over" full-page scroll of houses like Xerjoff
 * (prompts/home-page-style-switch.md).
 *
 * Two parts:
 *
 * - **The cover** is `position: sticky`. Every panel pins as it reaches the top
 *   and the next, later in the document, paints over it on its way up. A panel
 *   taller than the screen pins by its *bottom* edge (a negative `top`), so its
 *   lower part is read before it is covered.
 * - **One gesture, one section.** A wheel flick, a vertical swipe, or
 *   ↓ / ↑ / Page Down / Page Up / Space travels to the next stop and settles —
 *   a one-second ease-out, no spring. A panel much taller than the screen
 *   gets a stop per screen, so nothing is skipped. The trackpad's momentum
 *   after a flick is ignored, so one flick is one section, not three.
 *
 * Left alone, so the browser handles them as always: horizontal swipes (the
 * collection and ingredient rails), anything inside a form field, a dialog or
 * a menu, Tab focus, find-in-page and links, and the footer below the last
 * section.
 *
 * Off — a plain scrolling page, as Classic is — for visitors who ask their
 * device for less motion, and before hydration, so the first paint is never
 * the stacked layout's.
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
/** A panel only this much taller than the screen gets no extra stop. */
const SLACK = 0.25;

/** Whether an event started somewhere that owns its own scrolling. */
function isExempt(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], [role="menu"], [data-stack-exempt]',
    ) !== null
  );
}

export default function EditorialStack({ children }: { children: ReactNode }) {
  const panels = Children.toArray(children);
  const containerRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [tops, setTops] = useState<number[]>([]);
  /** Absolute scroll positions to stop at, top to bottom. */
  const stops = useRef<number[]>([]);

  // Whether to stack at all — and following the setting if it changes.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOn(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Measure: where each panel pins, and where the stops are.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!on || !container) return;

    const measure = () => {
      const viewport = window.innerHeight;
      const items = [...container.querySelectorAll<HTMLElement>(":scope > [data-panel]")];
      const containerTop = container.getBoundingClientRect().top + window.scrollY;

      const nextTops: number[] = [];
      const nextStops: number[] = [0];
      let offset = containerTop;

      items.forEach((item, index) => {
        const height = item.offsetHeight;
        nextTops.push(Math.min(0, viewport - height));

        if (index > 0) nextStops.push(offset);
        const overflow = height - viewport;
        if (overflow > viewport * SLACK) {
          for (let step = offset + viewport; step < offset + overflow; step += viewport) {
            nextStops.push(step);
          }
          nextStops.push(offset + overflow);
        }
        offset += height;
      });

      // The footer's top: the last stop. Below it the page scrolls normally.
      nextStops.push(offset);
      stops.current = nextStops;

      setTops((current) => (current.join() === nextTops.join() ? current : nextTops));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    for (const item of container.querySelectorAll(":scope > [data-panel]")) {
      observer.observe(item);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [on, panels.length]);

  // The gestures.
  useEffect(() => {
    if (!on) return;

    let travelling = false;
    let frame = 0;
    let lastWheel = 0;
    /** Set when a gesture has been spent; cleared by a pause in the stream. */
    let spent = false;
    let touchStart: { x: number; y: number } | null = null;

    const last = () => stops.current[stops.current.length - 1] ?? 0;

    /** Whether the stack, not the browser, should handle a move this way. */
    const owns = (direction: 1 | -1) => {
      const y = window.scrollY;
      return direction === 1 ? y < last() - 2 : y > 2 && y <= last() + 2;
    };

    const travel = (direction: 1 | -1) => {
      const y = window.scrollY;
      const list = stops.current;
      const target =
        direction === 1
          ? list.find((stop) => stop > y + 2)
          : [...list].reverse().find((stop) => stop < y - 2);
      if (target === undefined) return;

      travelling = true;
      const from = y;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / TRAVEL_MS);
        window.scrollTo({ top: from + (target - from) * ease(t), behavior: "instant" });
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          travelling = false;
        }
      };
      frame = requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || isExempt(event.target)) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const direction = event.deltaY > 0 ? 1 : -1;
      if (event.deltaY === 0 || !owns(direction)) return;

      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel > GESTURE_GAP_MS) spent = false;
      lastWheel = now;

      if (travelling || spent) return;
      spent = true;
      travel(direction);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || isExempt(event.target)) {
        touchStart = null;
        return;
      }
      const touch = event.touches[0];
      touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!touchStart) return;
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      // A sideways swipe belongs to the rail under it.
      if (Math.abs(dx) > Math.abs(dy)) {
        touchStart = null;
        return;
      }
      const direction = dy < 0 ? 1 : -1;
      if (!owns(direction)) return;
      event.preventDefault();
      if (travelling || Math.abs(dy) < SWIPE_PX) return;
      touchStart = null;
      travel(direction);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isExempt(event.target)) return;
      const down = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey);
      const up = ["ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey);
      if (!down && !up) return;
      // A focused button or link keeps Space for itself.
      if (event.key === " " && event.target instanceof Element && event.target.closest("a, button")) return;
      const direction = down ? 1 : -1;
      if (!owns(direction)) return;
      event.preventDefault();
      if (!travelling) travel(direction);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [on]);

  return (
    <div ref={containerRef} className="relative" data-stack={on ? "on" : "off"}>
      {panels.map((panel, index) => (
        <div
          key={index}
          data-panel=""
          style={on ? { position: "sticky", top: tops[index] ?? 0 } : undefined}
          className={
            on
              ? `flex flex-col [&>section]:flex [&>section]:grow [&>section]:flex-col [&>section]:justify-center ${
                  index === 0
                    ? "min-h-[calc(100svh-var(--header-h))]"
                    : // A soft shadow on the leading edge: two panels of the same
                      // ivory would otherwise meet without a visible seam, and the
                      // slide-over would read as an ordinary scroll.
                      "min-h-svh shadow-[0_-28px_56px_-28px_rgba(36,35,33,0.22)]"
                }`
              : undefined
          }
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
