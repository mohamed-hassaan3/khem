import ProductCard from "@/src/components/ecommerce/ProductCard";
import type { Locale } from "@/src/lib/i18n/config";
import type { ProductCardData } from "@/src/types/catalog";

/**
 * One family's products, grouped by how they are worn — Server Component, the
 * panel inside `<FamilyExplorer>`. An empty group is left out; an empty family
 * says so in one line.
 */
type Group = "wear" | "layer" | "carry" | "other";

const CARD_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

export function groupOf(product: ProductCardData): Group {
  if (product.productType === "BODY_MIST") return "layer";
  if (product.productType === "HAIR_MIST") return "carry";
  if (product.productType === "PERFUME" || (product.productType === null && product.collectionKind === "FRAGRANCE")) return "wear";
  return "other";
}

export default function FamilyShelf({
  products,
  locale,
  copy,
  emptyLabel,
}: {
  products: readonly ProductCardData[];
  locale: Locale;
  copy: Record<Group, { title: string; sub: string }>;
  emptyLabel: string;
}) {
  const groups = (["wear", "layer", "carry", "other"] as const)
    .map((key) => ({ key, items: products.filter((product) => groupOf(product) === key) }))
    .filter((group) => group.items.length > 0);

  if (groups.length === 0) {
    return <p className="py-12 text-center text-sm text-ground-muted">{emptyLabel}</p>;
  }

  return (
    <div className="grid gap-12 pt-10 md:gap-16 md:pt-14">
      {groups.map((group) => (
        <div key={group.key}>
          <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-ground-border pb-3 md:mb-8">
            <p className="font-heading text-[clamp(1.4rem,2.8vw,2.2rem)] leading-tight">{copy[group.key].title}</p>
            <p className="text-[11px] uppercase tracking-[0.22em] text-ground-muted">{copy[group.key].sub}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-4">
            {group.items.map((product) => (
              <ProductCard key={product.id} product={product} locale={locale} sizes={CARD_SIZES} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
