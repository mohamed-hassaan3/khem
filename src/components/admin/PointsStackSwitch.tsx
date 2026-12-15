"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setPointsStacking } from "@/src/actions/admin/benefits";
import { useAdminToast } from "@/src/providers/admin-toast-provider";

/**
 * One editable cell of the "Can these be combined?" table: may points be spent
 * beside a code, a sale price, a bundle or a Discovery credit.
 * (prompts/admin-people-and-benefits.md, Stage 6)
 */
export default function PointsStackSwitch({
  pair,
  allowed: initial,
  label,
}: {
  pair: "codes" | "promotions" | "offers" | "credit";
  allowed: boolean;
  /** e.g. "Points with a code" — for screen readers. */
  label: string;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const [allowed, setAllowed] = useState(initial);
  const [isPending, startTransition] = useTransition();

  function flip() {
    const next = !allowed;
    setAllowed(next);
    startTransition(async () => {
      const outcome = await setPointsStacking({ pair, allowed: next });
      toast(outcome.message);
      if (!outcome.ok) setAllowed(!next);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={allowed}
      aria-label={label}
      disabled={isPending}
      onClick={flip}
      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[12px] transition-colors duration-300 disabled:opacity-50 ${
        allowed ? "border-success/50 bg-success/10 text-success" : "border-ground-border text-ground-muted hover:border-gold/40"
      }`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${allowed ? "bg-success" : "bg-ground-subtle"}`} />
      {allowed ? "Yes" : "No"}
    </button>
  );
}
