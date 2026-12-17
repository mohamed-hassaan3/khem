"use client";

import { useEffect, useRef, useState } from "react";

import { displayCaps, isArabicScript } from "./copy";

/**
 * The hollow display word behind a flow — a house's name on `/collections`,
 * the active perfume's name on Signature and Noir.
 *
 * Fitted to the screen: each word is measured at its final letter-spacing and
 * sized to span the stage between the gutters, never past them; a short word
 * (NOIR) is capped by the stage's height so it does not swallow the bottles.
 * Re-fitted on resize and once the display face has loaded. Before the fit (no
 * JavaScript yet) the CSS `clamp()` size of the class stands in.
 *
 * A word in Arabic script is never letter-spaced or upper-cased; a Latin name
 * stays in capitals in both languages.
 */
export default function HollowWord({
  words,
  active,
  className,
  spacing,
  cap,
}: {
  words: readonly string[];
  active: number;
  className: string;
  /** Letter-spacing (em) the word is measured at — its final spacing. */
  spacing: number;
  /** Largest size, as a share of the stage's height. */
  cap: number;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [sizes, setSizes] = useState<number[] | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    const probe = probeRef.current;
    const stage = box?.parentElement;
    if (!box || !probe || !stage) return;

    const fit = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width) return;
      const gutter = width < 768 ? 32 : 80;
      const next = words.map((word) => {
        probe.style.letterSpacing = isArabicScript(word) ? "0" : `${spacing}em`;
        probe.textContent = displayCaps(word);
        const at100 = probe.getBoundingClientRect().width || 1;
        return Math.min((100 * (width - gutter)) / at100, height * cap);
      });
      setSizes(next);
      // The largest fitted size, for the stage's own layout: Noir's phone layout
      // keeps its buy row clear of the word with it (`.kf-noir-bar`).
      stage.style.setProperty("--kf-word-size", `${Math.max(...next).toFixed(1)}px`);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    // The display face may still be loading (it swaps in): measuring the
    // fallback would size the word too large. Re-fit whenever a face lands.
    const fonts = document.fonts;
    void fonts?.ready.then(fit);
    fonts?.addEventListener("loadingdone", fit);
    window.addEventListener("load", fit);
    return () => {
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", fit);
      window.removeEventListener("load", fit);
    };
  }, [words, spacing, cap]);

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className={`kf-hollow ${className}`}
      dir="auto"
    >
      {words.map((word, index) => {
        const arabic = isArabicScript(word);
        return (
          <span
            key={`${word}-${index}`}
            className={index === active ? "is-on" : undefined}
            style={{
              ...(sizes ? { fontSize: `${sizes[index]!.toFixed(1)}px` } : null),
              paddingInlineStart: arabic ? 0 : `${spacing}em`,
              ...(arabic ? { letterSpacing: 0 } : null),
            }}
          >
            {displayCaps(word)}
          </span>
        );
      })}
      <span ref={probeRef} className="kf-hollow-probe" />
    </div>
  );
}
