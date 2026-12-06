import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { gemHue } from "@/src/lib/collections/gems";
import type { Locale } from "@/src/lib/i18n/config";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * A stone as a full-colour typographic poster in its own hue — Server
 * Component, drawn as in the mockup: a hairline frame, "The stone" and the
 * price along the top, the name set large, the stone's line beneath, and a
 * large faint facet behind that turns on hover (and when the stone is chosen
 * in the selector). Opal, the one pale stone, takes ink type.
 */
const LIGHT_STONES = new Set(["opal"]);

export default function GemPoster({
  product,
  locale,
  kicker,
}: {
  product: ProductCardData;
  locale: Locale;
  kicker: string;
}) {
  const light = LIGHT_STONES.has(product.slug);
  return (
    <LocaleLink
      href={productHref(product)}
      style={{ background: gemHue(product.slug) }}
      className={`group relative isolate flex h-full min-h-60 flex-col justify-between overflow-hidden rounded-md p-5 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:p-6 ${
        light ? "text-ink" : "text-ivory"
      }`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-2 border border-current opacity-35" />
      <span
        aria-hidden="true"
        className="gem-facet-shape gem-poster-facet absolute -end-[18%] top-[22%] -z-1 aspect-square w-[90%] bg-current opacity-[0.08]"
      />
      <span className="relative flex items-center justify-between gap-3 text-[9px] uppercase tracking-[0.26em]">
        <span>{kicker}</span>
        <ProductPrice priceInCents={product.priceInCents} promotion={product.promotion} inline className="text-[10px] tracking-[0.12em]" />
      </span>
      <span className="relative grid gap-2.5">
        <span
          {...ltrIsland(locale)}
          className="font-heading text-[clamp(1.6rem,3.6vw,3.6rem)] uppercase leading-[0.9] tracking-[0.02em] [overflow-wrap:anywhere]"
        >
          {product.name}
        </span>
        {product.subtitle ? (
          <span dir="auto" className="max-w-[18ch] text-[15px] italic leading-tight opacity-90 sm:text-lg">
            {product.subtitle}
          </span>
        ) : null}
      </span>
    </LocaleLink>
  );
}
