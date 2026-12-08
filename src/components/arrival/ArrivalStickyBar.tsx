"use client";

import { useEffect, useRef, useState } from "react";

import StickyPurchaseBar from "@/src/components/ecommerce/StickyPurchaseBar";
import { formatVolume } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { useCartDrawer } from "@/src/providers/cart-drawer-provider";
import { useCart } from "@/src/providers/cart-provider";
import type { ProductPromotion } from "@/src/types/marketing";

/**
 * The headliner's buy bar on `/new-arrival` — the product page's
 * `<StickyPurchaseBar>`, so the bottle stands half out of it exactly as it
 * does there. It appears once the hero (`#arrival-hero`) has scrolled away and
 * steps aside while the footer is on screen, the same two rules
 * `<ProductPurchase>` applies. One unit per tap; the cart panel confirms.
 */
export interface ArrivalStickyBarProps {
  productId: string;
  name: string;
  priceInCents: number;
  promotion: ProductPromotion | null;
  volumeMl: number | null;
  inventory: number;
  locale: Locale;
  bottleCutout: { url: string; alt: string } | null;
}

const CONFIRMATION_MS = 2500;

export default function ArrivalStickyBar(props: ArrivalStickyBarProps) {
  const { addLine } = useCart();
  const { open } = useCartDrawer();
  const [heroGone, setHeroGone] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const hero = document.getElementById("arrival-hero");
    const footer = document.querySelector("[data-site-footer]");
    if (!hero) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === hero) {
            setHeroGone(!entry.isIntersecting && entry.boundingClientRect.top < 0);
          } else {
            setFooterInView(entry.isIntersecting);
          }
        }
      },
      { threshold: 0 },
    );
    observer.observe(hero);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    },
    [],
  );

  return (
    <StickyPurchaseBar
      isVisible={heroGone && !footerInView}
      name={props.name}
      priceInCents={props.priceInCents}
      promotion={props.promotion}
      volumeLine={formatVolume(props.volumeMl)}
      inventory={props.inventory}
      locale={props.locale}
      bottleCutout={props.bottleCutout}
      justAdded={justAdded}
      onAddToCart={() => {
        addLine(props.productId, 1, props.inventory);
        open();
        if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
        setJustAdded(true);
        timeoutRef.current = setTimeout(() => setJustAdded(false), CONFIRMATION_MS);
      }}
    />
  );
}
