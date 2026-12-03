"use client";

/**
 * Three materials, three stages — the perfume told through what it is made of
 * (prompts/pdp-materials-story.md, Stage B; Guerlain's L'Art & La Matière was
 * the reference: the raw material as the lead character).
 *
 * Desktop: the photograph frame holds still beside the text and changes as
 * each material reaches the middle of the screen. Phone: each material carries
 * its own photograph above its text. The photographs are the Ingredients
 * library's, so editing a material's image there changes it here too.
 */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useDictionary } from "@/src/providers/i18n-provider";
import type { ProductMaterial } from "@/src/services/product-story";

export default function ProductMaterials({
  id,
  materials,
  notesByTier,
}: {
  id: string;
  materials: ProductMaterial[];
  /** The perfume's own notes for each stage, minus the featured material. */
  notesByTier: Record<ProductMaterial["tier"], string[]>;
}) {
  const dict = useDictionary().productStory;
  const [active, setActive] = useState(0);
  const articles = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const nodes = articles.current.filter((node): node is HTMLElement => node !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [materials.length]);

  const roman = ["I", "II", "III"];

  return (
    <section id={id} className="ground-obsidian scroll-mt-[calc(var(--chrome-h,3.5rem)+3.25rem)] bg-ground-bg text-ground">
      <div className="mx-auto max-w-350 px-4 pt-16 sm:px-8 lg:px-12 lg:pt-24">
        <p className="text-[10px] uppercase tracking-[0.28em] text-ground-accent">{dict.materialsEyebrow}</p>
        <h2 className="mt-3 font-heading text-[clamp(1.9rem,4vw,3.6rem)] font-normal leading-tight">{dict.materialsTitle}</h2>

        <div className="mt-6 grid gap-0 pb-12 lg:grid-cols-2 lg:gap-18 lg:pb-0">
          {/* Desktop frame — decorative; each article carries its own alt text. */}
          <div aria-hidden="true" className="relative hidden lg:block">
            <div className="sticky top-[calc(var(--chrome-h,3.5rem)+5rem)] h-[min(72vh,44rem)] overflow-hidden bg-ground-bg">
              {materials.map((material, index) =>
                material.ingredient.imageUrl ? (
                  <Image
                    key={material.tier}
                    src={material.ingredient.imageUrl}
                    alt=""
                    fill
                    sizes="50vw"
                    className={`object-cover transition-[opacity,transform] duration-[1200ms] ease-luxury-bezier ${
                      index === active ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
                    }`}
                  />
                ) : null,
              )}
              <span className="pointer-events-none absolute inset-2.5 border border-ivory/30" />
              <span className="absolute bottom-5 start-6 font-heading text-[11px] uppercase tracking-[0.28em] text-ivory">
                {dict.tierShort[materials[active]?.tier ?? "TOP"]} · {materials[active]?.ingredient.name}
              </span>
            </div>
          </div>

          <div>
            {materials.map((material, index) => (
              <article
                key={material.tier}
                ref={(node) => {
                  articles.current[index] = node;
                }}
                data-index={index}
                className="grid content-start gap-3 border-t border-ground-border py-10 lg:min-h-[78vh] lg:content-center lg:border-t-0 lg:py-16"
              >
                {material.ingredient.imageUrl ? (
                  <div className="relative mb-2 aspect-[4/3] overflow-hidden lg:hidden">
                    <Image
                      src={material.ingredient.imageUrl}
                      alt={material.ingredient.imageAlt}
                      fill
                      sizes="100vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <p className="font-heading text-[11px] uppercase tracking-[0.26em] text-ground-accent">
                  {roman[index]} · {dict.tiers[material.tier]}
                </p>
                <h3 className="font-heading text-[clamp(2.1rem,4.6vw,4rem)] font-normal uppercase leading-none tracking-[0.03em]">
                  {material.ingredient.name}
                </h3>
                {material.ingredient.latinName ? (
                  <p className="text-base italic text-ground-accent" dir="ltr">
                    {material.ingredient.latinName}
                  </p>
                ) : null}
                {material.line ? (
                  <p className="max-w-[48ch] text-[15px] leading-relaxed text-ground/80" dir="auto">
                    {material.line}
                  </p>
                ) : null}
                <dl className="mt-2 grid grid-cols-3 border-t border-ground-border text-[12.5px]">
                  <div className="pe-3 pt-3">
                    <dt className="text-[9px] uppercase tracking-[0.24em] text-ground-accent">{dict.stage}</dt>
                    <dd className="mt-1">{dict.tierShort[material.tier]}</dd>
                  </div>
                  <div className="border-s border-ground-border px-3 pt-3">
                    <dt className="text-[9px] uppercase tracking-[0.24em] text-ground-accent">{dict.alongside}</dt>
                    <dd className="mt-1" dir="auto">{notesByTier[material.tier].join(" · ") || "—"}</dd>
                  </div>
                  <div className="border-s border-ground-border ps-3 pt-3">
                    <dt className="text-[9px] uppercase tracking-[0.24em] text-ground-accent">{dict.origin}</dt>
                    <dd className="mt-1" dir="auto">{material.ingredient.origin ?? "—"}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
