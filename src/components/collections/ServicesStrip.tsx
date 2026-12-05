"use client";

import { FlaskConical, Gift, RotateCcw, Truck } from "lucide-react";

import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useCurrency } from "@/src/providers/currency-provider";
import { useDeliveryTerms } from "@/src/providers/delivery-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * The house services that close every edition — the same four promises the
 * buy panel makes (`product.trust`), with the stored free-delivery threshold
 * in the visitor's currency. Client only for those two providers.
 */
export default function ServicesStrip({ tone }: { tone: EditionTone }) {
  const dict = useDictionary();
  const { formatPrice } = useCurrency();
  const terms = useDeliveryTerms();
  const trust = dict.product.trust;
  const items = [
    { key: "delivery", Icon: Truck, badge: trust.delivery },
    { key: "packaging", Icon: Gift, badge: trust.packaging },
    { key: "noBlindBuy", Icon: FlaskConical, badge: trust.noBlindBuy },
    { key: "returns", Icon: RotateCcw, badge: trust.returns },
  ] as const;

  return (
    <section
      aria-label={dict.editions.services}
      className={`${groundClass(tone)} border-t border-ground-border bg-ground-bg py-12 text-ground md:py-16 ${GUTTER}`}
    >
      <ul className="m-0 mx-auto grid max-w-350 list-none grid-cols-2 gap-x-4 gap-y-8 p-0 lg:grid-cols-4">
        {items.map(({ key, Icon, badge }) => (
          <li key={key} className="grid justify-items-start gap-2">
            <Icon size={20} strokeWidth={1.25} aria-hidden="true" className="text-ground-accent" />
            <p className="font-heading text-[13px] tracking-[0.08em]">{badge.title}</p>
            <p className="text-[12px] leading-relaxed text-ground-muted">
              {interpolate(badge.desc, { amount: formatPrice(terms.freeThresholdInCents) })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
