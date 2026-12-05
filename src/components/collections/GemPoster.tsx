import LocaleLink from "@/src/components/i18n/LocaleLink";
import type { Locale } from "@/src/lib/i18n/config";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * A stone as a full-colour typographic poster in its own hue — Server
 * Component. The hue is a fixed class per slug in `globals.css`
 * (`.gem-sapphire` …); an unknown stone takes the house gold.
 */
const GEM_CLASS: Record<string, string> = {
  sapphire: "gem-sapphire",
  lapis: "gem-lapis",
  amber: "gem-amber",
  emerald: "gem-emerald",
  turquoise: "gem-turquoise",
  opal: "gem-opal",
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export default function GemPoster({
  product,
  locale,
  index,
  kicker,
}: {
  product: ProductCardData;
  locale: Locale;
  index: number;
  kicker: string;
}) {
  return (
    <LocaleLink
      href={productHref(product)}
      aria-label={product.name}
      className={`${GEM_CLASS[product.slug] ?? "gem-default"} relative flex h-full min-h-60 flex-col justify-between overflow-hidden rounded-md p-5 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:p-7`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-2 border border-current opacity-25" />
      <span className="relative text-[9px] uppercase tracking-[0.28em] opacity-80">
        {kicker} · {ROMAN[index] ?? index + 1}
      </span>
      <span className="relative grid gap-2">
        <span {...ltrIsland(locale)} className="font-heading text-[clamp(1.9rem,4vw,3.4rem)] leading-none tracking-[0.04em]">
          {product.name}
        </span>
        {product.subtitle ? (
          <span dir="auto" className="text-[14px] italic leading-snug opacity-85 sm:text-base">
            {product.subtitle}
          </span>
        ) : null}
      </span>
    </LocaleLink>
  );
}
