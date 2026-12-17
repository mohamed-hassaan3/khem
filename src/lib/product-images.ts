import type { ProductImage } from "@/src/types/catalog";

/** The primary photograph of a product, by the same rule every surface uses. */
export function primaryImageOf<T extends Pick<ProductImage, "isPrimary" | "sortOrder">>(
  images: readonly T[],
): T | null {
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  return sorted.find((image) => image.isPrimary) ?? sorted[0] ?? null;
}
