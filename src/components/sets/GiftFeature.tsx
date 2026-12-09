import Image from "next/image";

import Reveal from "@/src/components/animation/Reveal";
import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import SetIncludes from "@/src/components/ecommerce/SetIncludes";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * The first gift set, presented wide: photograph on one side, the set's name,
 * contents and price on the other. "First" is the catalogue's own order (the
 * admin's sort), so the house chooses what leads.
 */
export default async function GiftFeature({ set, locale }: { set: ProductCardData; locale: Locale }) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.gift;
  const island = ltrIsland(locale);
  const href = productHref(set);

  return (
    <Reveal className="grid overflow-hidden border border-gold/35 md:grid-cols-[1.3fr_1fr]">
      <LocaleLink href={href} aria-label={set.name} className="img-zoom relative block aspect-4/3 overflow-hidden md:aspect-auto md:min-h-[34rem]">
        <Image src={set.primaryImage.url} alt={set.primaryImage.alt} fill sizes="(min-width: 768px) 56vw, 100vw" className="object-cover" />
      </LocaleLink>
      <div className="flex flex-col justify-center gap-4 bg-surface p-7 md:p-14">
        <p className="eyebrow text-ground-accent">{set.badge ?? copy.featured}</p>
        <h3 {...island} className="font-heading text-3xl font-normal leading-tight md:text-5xl">
          <LocaleLink href={href} className="text-ground no-underline transition-colors duration-300 ease-out hover:text-ground-accent">
            {set.name}
          </LocaleLink>
        </h3>
        {set.format ? <p {...island} className="text-[10px] uppercase tracking-[0.24em] text-ground-muted">{set.format}</p> : null}
        <p dir="auto" className="text-[13px] leading-loose text-ground-muted md:text-sm">{set.description}</p>
        {set.includes.length > 0 ? (
          <div {...island} className="border-t border-ground-border pt-4">
            <SetIncludes includes={set.includes} tone="dark" />
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <ProductPrice priceInCents={set.priceInCents} promotion={set.promotion} showPercent className="me-2 font-heading text-2xl text-ground-accent" />
          <BagButton productId={set.id} inventory={set.inventory} className="btn-gold" />
        </div>
      </div>
    </Reveal>
  );
}
