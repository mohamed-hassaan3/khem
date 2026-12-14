"use client";

import { Gift } from "lucide-react";

import LocaleLink from "@/src/components/i18n/LocaleLink";
import type { GiftCard } from "@/src/lib/gift";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import type { Locale } from "@/src/lib/i18n/config";
import { useGiftSettings } from "@/src/providers/gift-settings-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * "Your gifts" — every card in the order, read back before paying. Editing
 * happens in the bag, where the cards live; this is a review, not a form.
 */
export default function CheckoutGifts({
  gifts,
  productNames,
  locale,
}: {
  gifts: readonly GiftCard[];
  /** productId → name, from the resolved bag. */
  productNames: ReadonlyMap<string, string>;
  locale: Locale;
}) {
  const dict = useDictionary();
  const copy = dict.gift;
  const island = ltrIsland(locale);
  const settings = useGiftSettings();
  if (gifts.length === 0) return null;
  const lede = settings.cards && settings.wrap
    ? copy.checkoutLede
    : settings.cards
      ? copy.checkoutLedeCardOnly
      : copy.checkoutLedeWrapOnly;

  return (
    <section
      aria-labelledby="checkout-gifts"
      className="rounded-lg border border-gold/30 bg-gradient-to-br from-white to-ground-bg p-4 lg:p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-white"
          >
            <Gift size={14} strokeWidth={1.5} />
          </span>
          <h2 id="checkout-gifts" className="font-heading text-[12px] uppercase tracking-[0.22em] text-ground">
            {copy.checkoutHeading}
          </h2>
        </div>
        <LocaleLink
          href="/cart"
          className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-ground-muted underline-offset-4 transition-colors duration-300 hover:text-ground hover:underline"
        >
          {copy.editInBag}
        </LocaleLink>
      </div>

      <p className="mt-2 text-[12px] leading-relaxed text-ground-muted">{lede}</p>

      <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
        {gifts.map((card) => (
          <li key={card.id} className="rounded-md border border-ground-border bg-white/80 px-3 py-2.5">
            <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[10px] uppercase tracking-[0.18em] text-ground-accent">
              <span dir="auto">
                {card.message === ""
                  ? copy.wrapOnly
                  : card.recipient
                    ? interpolate(copy.cardFor, { name: card.recipient })
                    : copy.cardNoName}
              </span>
              <span {...island} className="normal-case tracking-normal text-ground-subtle">
                {productNames.get(card.productId) ?? ""}
              </span>
            </p>
            {card.message ? (
              <p
                dir="auto"
                className="mt-1.5 whitespace-pre-line break-words gift-script text-[13px] leading-snug text-ground"
              >
                {card.message}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
