import Image from "next/image";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductFlag from "@/src/components/ecommerce/ProductFlag";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import SetIncludes from "@/src/components/ecommerce/SetIncludes";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { ltrIsland } from "@/src/lib/i18n/rtl";
import { productHref } from "@/src/lib/routes";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * A boxed set on its own page — larger and more considered than the catalogue
 * card. The count on the photograph ("12 vials", "2 pieces") is the length of
 * the stored contents list, so it can never disagree with the list beneath it,
 * which shows three entries and opens the rest in place (Fix C).
 *
 * The whole card links to the set's page; the "+ N more" toggle and the bag
 * button sit above that link, so neither navigates.
 */
export default async function SetCard({
  set,
  locale,
  unit,
  tone = "light",
  showCredit,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
}: {
  set: ProductCardData;
  locale: Locale;
  unit: "vials" | "pieces";
  tone?: "light" | "dark";
  showCredit: boolean;
  sizes?: string;
}) {
  const dict = await getDictionary(locale);
  const copy = dict.quickAccess.sets;
  const island = ltrIsland(locale);
  const count = set.includes.length;
  const isSoldOut = set.inventory === 0;
  const unitLabel = unit === "vials" ? copy.vialUnit : copy.pieceUnit;

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden border ${
        tone === "dark" ? "border-ground-border bg-surface" : "border-ground-border bg-white/70"
      }`}
    >
      <div className={`img-zoom relative aspect-square overflow-hidden bg-(--card-bg) ${isSoldOut ? "opacity-60 grayscale-[0.35]" : ""}`}>
        <Image src={set.primaryImage.url} alt={set.primaryImage.alt} fill sizes={sizes} className="object-cover" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/45 to-transparent" />
        {isSoldOut ? (
          <ProductFlag label={dict.product.soldOut} locale={locale} tone="muted" />
        ) : set.badge ? (
          <ProductFlag label={set.badge} locale={locale} island />
        ) : null}
        {count > 0 ? (
          <span className="absolute end-4 top-3 text-end text-ivory">
            <span className="block font-heading text-3xl leading-none" dir="ltr">
              {String(count).padStart(2, "0")}
            </span>
            <span className="text-[9px] uppercase tracking-[0.24em] text-ivory/80">{unitLabel}</span>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-6">
        <div {...island} className="flex flex-1 flex-col">
          {set.format ? <p className="eyebrow mb-2 text-[9px]">{set.format}</p> : null}
          <h3 className="mb-2 font-heading text-xl font-normal leading-snug tracking-wide text-ground md:text-2xl">
            {set.name}
          </h3>
          <p className="mb-5 line-clamp-2 text-[13px] leading-relaxed text-ground-muted">{set.description}</p>

          {count > 0 ? (
            <div className="mb-5">
              <p className="mb-2.5 text-[9px] uppercase tracking-[0.24em] text-ground-muted">{dict.discovery.includes}</p>
              <SetIncludes includes={set.includes} tone={tone} />
            </div>
          ) : null}

          {showCredit ? (
            <p className="mb-5 bg-ground-accent/8 px-3.5 py-2.5 text-[11px] tracking-wide text-ground-muted">
              <span aria-hidden="true" className="text-ground-accent">✦ </span>
              {copy.credit}
            </p>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-ground-border pt-4">
          <ProductPrice
            priceInCents={set.priceInCents}
            promotion={set.promotion}
            showPercent
            className="font-heading text-lg text-ground-accent"
          />
          <BagButton
            productId={set.id}
            inventory={set.inventory}
            className={`relative z-2 h-11 px-5 text-[10px] ${tone === "dark" ? "btn-gold" : "btn-primary"}`}
          />
        </div>
      </div>

      <LocaleLink
        href={productHref(set)}
        aria-label={set.name}
        className="absolute inset-0 z-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      />
    </article>
  );
}
