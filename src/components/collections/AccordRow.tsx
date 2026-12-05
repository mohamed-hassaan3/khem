import Image from "next/image";

import AddToBagButton from "@/src/components/ecommerce/AddToBagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { GUTTER, groundClass, type EditionTone } from "@/src/components/collections/tone";
import { formatVolume } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * One accord as a full row — Server Component (Hair Mist). The mist's
 * photographs on one side; on the other its name, its namesake perfume's line,
 * a few notes, "the same accord in other forms" with live prices, and the
 * bag. Rows alternate sides.
 */
export default function AccordRow({
  mist,
  perfume,
  sibling,
  locale,
  tone,
  reversed,
  kind,
  notes,
  copy,
}: {
  mist: ProductCardData;
  /** The namesake Eau de Parfum, when there is one. */
  perfume: ProductCardData | null;
  /** The other mist of the accord (the Body Mist), when there is one. */
  sibling: ProductCardData | null;
  locale: Locale;
  tone: EditionTone;
  reversed: boolean;
  kind: (product: ProductCardData) => string;
  notes: readonly string[];
  copy: { otherForms: string; here: string; lighter: string };
}) {
  const volume = formatVolume(mist.volumeMl);
  const line = perfume?.subtitle ?? mist.subtitle;
  const forms = [
    { product: mist, here: true },
    ...(perfume ? [{ product: perfume, here: false }] : []),
    ...(sibling ? [{ product: sibling, here: false }] : []),
  ];

  return (
    <article className={`${groundClass(tone)} bg-ground-bg py-12 text-ground md:py-20 ${GUTTER}`}>
      <div className="mx-auto grid max-w-350 items-center gap-8 md:grid-cols-2 md:gap-16">
        <LocaleLink
          href={productHref(mist)}
          aria-label={mist.name}
          className={`group relative block aspect-4/5 overflow-hidden rounded-md bg-(--card-bg) ${reversed ? "md:order-2" : ""}`}
        >
          <Image src={mist.primaryImage.url} alt={mist.primaryImage.alt} fill sizes="(min-width: 768px) 50vw, 100vw" loading="lazy" className={`object-cover transition-opacity duration-[1200ms] ease-luxury-bezier ${mist.hoverImage ? "group-hover:opacity-0" : ""}`} />
          {mist.hoverImage ? (
            <Image src={mist.hoverImage.url} alt="" aria-hidden="true" fill sizes="(min-width: 768px) 50vw, 100vw" loading="lazy" className="object-cover opacity-0 transition-opacity duration-[1200ms] ease-luxury-bezier group-hover:opacity-100" />
          ) : null}
        </LocaleLink>

        <div className="grid content-center gap-4">
          <p className="eyebrow">
            <span dir="auto">{kind(mist)}</span>
            {volume ? ` · ${volume}` : ""}
          </p>
          <h2 {...ltrIsland(locale)} className="font-heading text-[clamp(2rem,4.4vw,4rem)] font-normal leading-[1.02] tracking-[0.03em]">
            {mist.name}
          </h2>
          {line ? <p dir="auto" className="text-lg italic leading-snug text-ground-muted">{line}</p> : null}
          {notes.length > 0 ? (
            <p dir="auto" className="max-w-[46ch] text-[13px] leading-relaxed text-ground-muted">
              {notes.join(" · ")}
              {perfume ? ` — ${copy.lighter}` : ""}
            </p>
          ) : null}

          {forms.length > 1 ? (
            <nav aria-label={copy.otherForms} className="mt-2 max-w-md">
              <p className="mb-2 text-[10px] uppercase tracking-[0.24em] text-ground-accent">{copy.otherForms}</p>
              <ul className="m-0 list-none border-t border-ground-border p-0">
                {forms.map(({ product, here }) => {
                  const label = `${kind(product)}${formatVolume(product.volumeMl) ? ` · ${formatVolume(product.volumeMl)}` : ""}`;
                  const row = (
                    <>
                      <span dir="auto">{here ? `${label} · ${copy.here}` : label}</span>
                      <ProductPrice priceInCents={product.priceInCents} promotion={product.promotion} inline className="text-[13px] tabular-nums" />
                      <span aria-hidden="true" className="w-4 text-end rtl:rotate-180">{here ? "" : "→"}</span>
                    </>
                  );
                  return (
                    <li key={product.id} className="border-b border-ground-border">
                      {here ? (
                        <span aria-current="page" className="grid grid-cols-[1fr_auto_1rem] items-center gap-4 py-3 text-[13px] text-ground">
                          {row}
                        </span>
                      ) : (
                        <LocaleLink href={productHref(product)} className="grid grid-cols-[1fr_auto_1rem] items-center gap-4 py-3 text-[13px] text-ground-muted no-underline transition-colors duration-300 ease-out hover:text-ground">
                          {row}
                        </LocaleLink>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}

          <div className="mt-2 flex items-center gap-4">
            <ProductPrice priceInCents={mist.priceInCents} promotion={mist.promotion} inline className="font-heading text-2xl tabular-nums" />
            <AddToBagButton productId={mist.id} name={mist.name} inventory={mist.inventory} />
          </div>
        </div>
      </div>
    </article>
  );
}
