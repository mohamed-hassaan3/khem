import Image from "next/image";

import { trimmedCutoutUrl } from "@/src/lib/cutout";
import type { ProductImage } from "@/src/types/catalog";

/**
 * A flacon standing in gold light — the New Arrival page's one image idiom.
 *
 * Two inputs, because the catalogue has both: a **bottle cut-out** (a
 * transparent PNG, set per product in the admin's story section) stands free on
 * a floor shadow; without one, the **primary photograph** is shown in an arched
 * frame — the temple doorway — so a product with no cut-out still reads as an
 * object on a stage rather than a rectangle pasted on black. Kyphi and Mendesian
 * have no cut-out today; Onyx Night and Amber do.
 *
 * The stage is a fixed box per size, so nothing shifts when the image arrives.
 */
export type BottleStageSize = "hero" | "chapter" | "podium" | "tile";

const BOX: Record<BottleStageSize, { frame: string; cutout: string; halo: string; floor: string; sizes: string }> = {
  hero: {
    frame: "w-40 sm:w-48 md:w-52 xl:w-56",
    cutout: "h-64 sm:h-72 md:h-[22rem] xl:h-[24rem]",
    halo: "size-[26rem] md:size-[40rem]",
    floor: "h-8 w-56 md:h-10 md:w-80",
    sizes: "(min-width: 768px) 256px, 208px",
  },
  chapter: {
    frame: "w-48 sm:w-56 md:w-72 xl:w-80",
    cutout: "h-72 sm:h-80 md:h-[28rem] xl:h-[32rem]",
    halo: "size-[22rem] md:size-[34rem]",
    floor: "h-7 w-52 md:h-9 md:w-72",
    sizes: "(min-width: 768px) 240px, 208px",
  },
  podium: {
    frame: "w-36 md:w-44",
    cutout: "h-56 md:h-72",
    halo: "size-72 md:size-[26rem]",
    floor: "h-6 w-40 md:h-7 md:w-52",
    sizes: "(min-width: 768px) 176px, 144px",
  },
  tile: {
    frame: "w-24 md:w-32",
    cutout: "h-40 md:h-56",
    halo: "size-56 md:size-80",
    floor: "h-5 w-32 md:h-6 md:w-44",
    sizes: "(min-width: 768px) 128px, 96px",
  },
};

export interface BottleStageProps {
  cutout: { url: string; alt: string } | null;
  image: ProductImage | null;
  size: BottleStageSize;
  /** The hero's flacon is the page's largest image: fetch it first. */
  priority?: boolean;
  className?: string;
  /** Extra classes on the bottle itself (an entrance animation, a hover hook). */
  bottleClassName?: string;
}

export default function BottleStage({
  cutout,
  image,
  size,
  priority = false,
  className = "",
  bottleClassName = "",
}: BottleStageProps) {
  const box = BOX[size];
  const loading = priority ? "eager" : "lazy";

  return (
    <div className={`relative flex items-end justify-center ${className}`}>
      <span
        aria-hidden="true"
        className={`qa-halo pointer-events-none absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2 ${box.halo}`}
      />

      <div className={`relative ${bottleClassName}`}>
        {cutout ? (
          <Image
            src={trimmedCutoutUrl(cutout.url)}
            alt={cutout.alt}
            width={300}
            height={735}
            sizes={box.sizes}
            loading={loading}
            fetchPriority={priority ? "high" : "auto"}
            className={`relative z-1 w-auto object-contain object-bottom drop-shadow-[0_18px_24px_rgba(0,0,0,0.45)] ${box.cutout}`}
          />
        ) : image ? (
          <div
            className={`relative z-1 aspect-[3/4.4] overflow-hidden rounded-t-full border border-gold/45 bg-surface shadow-[0_30px_60px_rgba(0,0,0,0.5)] ${box.frame}`}
          >
            <Image
              src={image.url}
              alt={image.alt}
              fill
              sizes={box.sizes}
              loading={loading}
              fetchPriority={priority ? "high" : "auto"}
              className="object-cover"
            />
            {/* A hairline inside the arch, as on a carved doorway. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-t-full border border-gold-soft/30"
            />
          </div>
        ) : null}

        <span
          aria-hidden="true"
          className={`qa-floor pointer-events-none absolute -bottom-4 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 ${box.floor}`}
        />
      </div>
    </div>
  );
}

/** The primary photograph of a product, by the same rule every surface uses. */
export function primaryImageOf(images: readonly ProductImage[]): ProductImage | null {
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  return sorted.find((image) => image.isPrimary) ?? sorted[0] ?? null;
}
