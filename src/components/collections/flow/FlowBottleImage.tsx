import Image from "next/image";

import { trimmedCutoutUrl } from "@/src/lib/cutout";

import type { FlowBottle } from "./types";

/**
 * A flow bottle: the cut-out standing free, or — for a product without one —
 * its primary photograph in an arched frame, the rule `BottleStage` sets for
 * New Arrival. Height comes from the caller's CSS (`--h` or a class); width
 * follows the glass. Works in server and client components alike.
 */
export default function FlowBottleImage({
  bottle,
  sizes,
  priority = false,
  className = "",
  alt,
}: {
  bottle: Pick<FlowBottle, "cutout" | "image" | "name">;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Override the alt (e.g. "" when the name is printed right beside it). */
  alt?: string;
}) {
  const loading = priority ? "eager" : "lazy";
  const fetchPriority = priority ? "high" : "auto";

  if (bottle.cutout) {
    return (
      <Image
        src={trimmedCutoutUrl(bottle.cutout.url)}
        alt={alt ?? bottle.cutout.alt}
        width={300}
        height={735}
        sizes={sizes}
        loading={loading}
        fetchPriority={fetchPriority}
        draggable={false}
        className={`kf-glass ${className}`}
      />
    );
  }

  if (bottle.image) {
    return (
      <span className={`kf-glass kf-arch ${className}`}>
        <Image
          src={bottle.image.url}
          alt={alt ?? bottle.image.alt}
          fill
          sizes={sizes}
          loading={loading}
          fetchPriority={fetchPriority}
          draggable={false}
          className="object-cover"
        />
      </span>
    );
  }

  return null;
}
