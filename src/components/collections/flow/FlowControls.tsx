"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * Previous · Pause/Play · Next — every flow carries all three, so motion is
 * never something a visitor cannot stop (WCAG 2.2.2). The chevrons mirror on
 * `/ar`, where "next" lies to the left.
 */
export default function FlowControls({
  paused,
  onPrev,
  onNext,
  onToggle,
  className = "",
}: {
  paused: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
  className?: string;
}) {
  const copy = useDictionary().collectionsFlow.controls;
  return (
    <div className={`kf-ctrl ${className}`}>
      <button type="button" className="kf-icon-btn" aria-label={copy.previous} onClick={onPrev}>
        <ChevronLeft strokeWidth={1.25} aria-hidden="true" className="rtl:rotate-180" />
      </button>
      <button type="button" className="kf-icon-btn" aria-label={paused ? copy.play : copy.pause} onClick={onToggle}>
        {paused ? <Play strokeWidth={1.25} aria-hidden="true" /> : <Pause strokeWidth={1.25} aria-hidden="true" />}
      </button>
      <button type="button" className="kf-icon-btn" aria-label={copy.next} onClick={onNext}>
        <ChevronRight strokeWidth={1.25} aria-hidden="true" className="rtl:rotate-180" />
      </button>
    </div>
  );
}
