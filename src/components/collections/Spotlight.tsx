import Image from "next/image";

import AddToBagButton from "@/src/components/ecommerce/AddToBagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import { formatVolume } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import type { NotesPyramid } from "@/src/lib/product-card";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * One product across the screen — Server Component. Two photographs (the
 * second rises on hover), the product's line, its pyramid, price, and the two
 * ways on: its page, or the bag. `reversed` swaps the sides (Noir's second).
 */
export default function Spotlight({
  product,
  locale,
  tone,
  reversed = false,
  kicker,
  pyramid,
  copy,
}: {
  product: ProductCardData;
  locale: Locale;
  tone: EditionTone;
  reversed?: boolean;
  kicker: string;
  pyramid: NotesPyramid | null;
  copy: { eyebrow: string; discover: string; tiers: { TOP: string; HEART: string; BASE: string } };
}) {
  const href = productHref(product);
  const volume = formatVolume(product.volumeMl);
  const tiers = pyramid
    ? ([
        ["TOP", pyramid.top],
        ["HEART", pyramid.heart],
        ["BASE", pyramid.base],
      ] as const).filter(([, notes]) => notes.length > 0)
    : [];

  return (
    <section className={`${groundClass(tone)} bg-ground-bg py-14 text-ground md:py-24 ${GUTTER}`}>
      <div className="mx-auto grid max-w-350 items-center gap-8 md:grid-cols-2 md:gap-16">
        <LocaleLink
          href={href}
          aria-label={product.name}
          className={`group relative block aspect-4/5 overflow-hidden rounded-md bg-(--card-bg) ${reversed ? "md:order-2" : ""}`}
        >
          <Image
            src={product.primaryImage.url}
            alt={product.primaryImage.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            loading="lazy"
            className={`object-cover transition-[opacity,transform] duration-[1200ms] ease-luxury-bezier motion-reduce:transition-none ${
              product.hoverImage ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"
            }`}
          />
          {product.hoverImage ? (
            <Image
              src={product.hoverImage.url}
              alt=""
              aria-hidden="true"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              loading="lazy"
              className="scale-105 object-cover opacity-0 transition-[opacity,transform] duration-[1200ms] ease-luxury-bezier group-hover:scale-100 group-hover:opacity-100 motion-reduce:transition-none"
            />
          ) : null}
        </LocaleLink>

        <div className="grid content-center gap-4 md:gap-5">
          <p className="eyebrow">
            {copy.eyebrow} · <span dir="auto">{kicker}</span>
          </p>
          <h2 {...ltrIsland(locale)} className="font-heading text-[clamp(2.2rem,5vw,4.6rem)] font-normal leading-[1.02] tracking-[0.03em]">
            {product.name}
          </h2>
          {product.subtitle ? (
            <p dir="auto" className="text-lg italic leading-snug text-ground-muted md:text-xl">
              {product.subtitle}
            </p>
          ) : null}

          {tiers.length > 0 ? (
            <dl className="mt-1 grid max-w-md border-t border-ground-border">
              {tiers.map(([tier, notes]) => (
                <div key={tier} className="grid grid-cols-[4.5rem_1fr] gap-3 border-b border-ground-border py-2.5">
                  <dt className="pt-0.5 text-[10px] uppercase tracking-[0.24em] text-ground-accent">{copy.tiers[tier]}</dt>
                  <dd dir="auto" className="text-[13px] leading-snug">{notes.join(" · ")}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <p className="flex items-baseline gap-2 text-[15px]">
            <ProductPrice priceInCents={product.priceInCents} promotion={product.promotion} inline className="text-[15px] tabular-nums" />
            {volume ? <span className="text-[13px] text-ground-muted">· {volume}</span> : null}
          </p>

          <div className="flex items-center gap-3">
            <LocaleLink href={href} className="btn btn-primary h-12 rounded-md px-8 text-[11px] tracking-[0.22em] no-underline">
              {copy.discover}
            </LocaleLink>
            <AddToBagButton productId={product.id} name={product.name} inventory={product.inventory} />
          </div>
        </div>
      </div>
    </section>
  );
}
