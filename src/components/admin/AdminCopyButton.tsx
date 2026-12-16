"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * A Desk button that copies one value (an email, a phone number) and says so.
 *
 * Clipboard access can be refused; the button then says "Copy failed" rather
 * than pretending, and the value is still on the page to select by hand.
 */
export default function AdminCopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copy() {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), 2400);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${label}: ${value}`}
      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-ground-border bg-transparent px-3.5 text-[13px] text-ground transition-colors duration-300 hover:border-gold/40"
    >
      {state === "copied" ? (
        <Check size={14} strokeWidth={1.5} aria-hidden="true" className="text-success" />
      ) : (
        <Copy size={14} strokeWidth={1.5} aria-hidden="true" />
      )}
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}</span>
    </button>
  );
}
