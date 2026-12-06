import Image from "next/image";

import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import type { Locale } from "@/src/lib/i18n/config";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * "Still choosing?" — the house's discovery set, and the Discovery Credit that
 * returns its price toward a full flacon. Server Component. The page renders
 * it only while the credit is enabled, so it never promises one that is off.
 */
export default function DiscoverySplit({
  set,
  locale,
  tone,
  copy,
}: {
  set: ProductCardData;
  locale: Locale;
  tone: EditionTone;
  copy: { eyebrow: string; body: string; cta: string };
}) {
  const href = productHref(set);
  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-14 text-ground md:py-24 ${GUTTER}`}>
      <div className="mx-auto grid max-w-350 items-center gap-8 md:grid-cols-[6fr_5fr] md:gap-16">
        <div className="relative aspect-4/3 overflow-hidden rounded-md bg-(--card-bg)">
          <Image src={set.primaryImage.url} alt={set.primaryImage.alt} fill sizes="(min-width: 768px) 55vw, 100vw" loading="lazy" className="object-cover" />
        </div>
        <div className="grid content-center gap-4">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 {...ltrIsland(locale)} className="font-heading text-[clamp(1.9rem,4vw,3.4rem)] font-normal leading-tight">
            {set.name}
          </h2>
          <p dir="auto" className="max-w-[46ch] text-[14px] leading-relaxed text-ground-muted">{copy.body}</p>
          <p className="text-[15px]">
            <ProductPrice priceInCents={set.priceInCents} promotion={set.promotion} inline className="text-[15px] tabular-nums" />
          </p>
          <div>
            <LocaleLink href={href} className="btn btn-outline inline-flex h-12 items-center rounded-md px-8 text-[11px] tracking-[0.22em] no-underline">
              {copy.cta}
            </LocaleLink>
          </div>
        </div>
      </div>
    </section>
  );
}
