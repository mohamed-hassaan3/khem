"use client";

import { Gift } from "lucide-react";
import { useState } from "react";

import GiftCardForm from "@/src/components/gift/GiftCardForm";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useCart } from "@/src/providers/cart-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * The gift cards riding on one bag line — under the line in the drawer and on
 * `/cart`. Each can be rewritten or removed; removing a card keeps the bottle.
 */
export default function GiftLineCards({ productId }: { productId: string }) {
  const dict = useDictionary();
  const copy = dict.gift;
  const { gifts, updateGift, removeGift } = useCart();
  const [editing, setEditing] = useState<string | null>(null);

  const cards = gifts.filter((card) => card.productId === productId);
  if (cards.length === 0) return null;

  return (
    <ul className="mt-3 flex flex-col gap-2">
      {cards.map((card) => (
        <li
          key={card.id}
          className="rounded-md border border-gold/30 bg-gradient-to-br from-white to-ground-bg px-3 py-2.5"
        >
          {editing === card.id ? (
            <GiftCardForm
              compact
              initial={{ recipient: card.recipient, message: card.message }}
              submitLabel={copy.save}
              wrappedLabel={copy.save}
              onSubmit={(next) => {
                const ok = updateGift(card.id, next);
                if (ok) setEditing(null);
                return ok;
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-white"
              >
                <Gift size={12} strokeWidth={1.5} />
              </span>
              <div className="min-w-0 flex-1">
                <p dir="auto" className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-accent">
                  {card.message === ""
                    ? copy.wrapOnly
                    : card.recipient
                      ? interpolate(copy.cardFor, { name: card.recipient })
                      : copy.cardNoName}
                </p>
                {card.message ? (
                  <p
                    dir="auto"
                    className="mt-1 line-clamp-2 whitespace-pre-line break-words gift-script text-[13px] leading-snug text-ground"
                  >
                    {card.message}
                  </p>
                ) : null}
                <div className="mt-1.5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditing(card.id)}
                    className="min-h-8 text-[10px] uppercase tracking-[0.16em] text-ground-muted transition-colors duration-300 hover:text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent"
                  >
                    {card.message === "" ? copy.addCard : copy.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGift(card.id)}
                    className="min-h-8 text-[10px] uppercase tracking-[0.16em] text-ground-muted transition-colors duration-300 hover:text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent"
                  >
                    {copy.remove}
                  </button>
                </div>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** "Gift wrapping — Complimentary", for any bag summary, only when cards exist. */
export function GiftWrapRow({ className = "" }: { className?: string }) {
  const dict = useDictionary();
  const { gifts } = useCart();
  if (gifts.length === 0) return null;

  return (
    <div className={`flex justify-between py-0.5 ${className}`}>
      <dt className="flex items-center gap-1.5 text-ground-muted">
        <Gift size={12} strokeWidth={1.25} aria-hidden="true" className="text-ground-accent" />
        {dict.gift.wrapRow}
      </dt>
      <dd className="text-ground-accent">{dict.gift.complimentary}</dd>
    </div>
  );
}
