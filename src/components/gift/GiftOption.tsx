"use client";

import { Check, ChevronDown, Gift } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import GiftCardForm from "@/src/components/gift/GiftCardForm";
import { useCart } from "@/src/providers/cart-provider";
import { isGiftingOffered } from "@/src/lib/gift";
import { useGiftSettings } from "@/src/providers/gift-settings-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * "Make it a gift" — under the buy controls on every product page
 * (prompts/gift-wrap-message.md). Adds one bottle carrying a hand-written card;
 * wrapping is complimentary, so nothing here touches a price.
 */
export interface GiftOptionProps {
  productId: string;
  inventory: number;
}

const CONFIRMATION_MS = 2800;

export default function GiftOption({ productId, inventory }: GiftOptionProps) {
  const dict = useDictionary();
  const copy = dict.gift;
  const { addGift } = useCart();
  const settings = useGiftSettings();
  const panelId = useId();

  const [open, setOpen] = useState(false);
  // Remounts the form empty after each card is added.
  const [formKey, setFormKey] = useState(0);
  const [justAdded, setJustAdded] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    },
    [],
  );

  // Sold out, or the house offers no gifting at all (Admin → Settings → Gifting).
  if (inventory === 0 || !isGiftingOffered(settings)) return null;

  const hint = settings.cards && settings.wrap
    ? copy.openHint
    : settings.cards
      ? copy.openHintCardOnly
      : copy.openHintWrapOnly;

  const handleSubmit = (card: { recipient: string; message: string }) => {
    const accepted = addGift(productId, card, inventory);
    if (!accepted) return false;

    setOpen(false);
    setFormKey((key) => key + 1);
    setJustAdded(true);
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setJustAdded(false), CONFIRMATION_MS);
    return true;
  };

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-ground-border bg-gradient-to-b from-white/80 to-ground-bg lg:mt-5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="group flex w-full items-center gap-3.5 px-3.5 py-3 text-start transition-colors duration-300 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ground-accent lg:px-4"
      >
        <span
          aria-hidden="true"
          className={`grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-500 ease-luxury-bezier ${
            justAdded
              ? "border-transparent bg-gradient-to-br from-gold-soft to-gold-deep text-white"
              : "border-gold/40 text-ground-accent group-hover:border-gold"
          }`}
        >
          {justAdded ? <Check size={15} strokeWidth={1.5} /> : <Gift size={15} strokeWidth={1.25} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-[11px] uppercase tracking-[0.22em] text-ground">
            {justAdded ? copy.added : copy.open}
          </span>
          <span className="mt-0.5 block text-[11px] text-ground-muted">{hint}</span>
        </span>
        <ChevronDown
          size={16}
          strokeWidth={1.25}
          aria-hidden="true"
          className={`shrink-0 text-ground-muted transition-transform duration-500 ease-luxury-bezier motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-luxury-bezier motion-reduce:transition-none ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-ground-border px-3.5 pb-4 pt-4 lg:px-4">
            <GiftCardForm
              key={formKey}
              submitLabel={copy.add}
              wrappedLabel={copy.addWrapped}
              onSubmit={handleSubmit}
              onCancel={() => setOpen(false)}
              refusal={copy.unavailable}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
