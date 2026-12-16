import { Plus } from "lucide-react";

import AdminLink from "@/src/components/admin/AdminLink";
import AdminSearch from "@/src/components/admin/AdminSearch";
import FilterChips from "@/src/components/admin/FilterChips";
import {
  AdminCell,
  AdminEmpty,
  AdminLinkButton,
  AdminPageHeader,
  AdminRow,
  AdminTable,
} from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { matchesTerm, searchTerm } from "@/src/lib/admin/filter";
import { egp } from "@/src/lib/admin/money";
import { needsAttention, type ReadinessCheck } from "@/src/lib/admin/product-readiness";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listProductOverview, type ProductOverview } from "@/src/services/admin/product-overview";

/**
 * Products — every bottle at a glance, and what each one still needs.
 *
 * (prompts/admin-catalogue-redesign.md, Stage 8.1, mockup A.) A photo, the
 * type and the collection by name, price with cost and margin, stock, and four
 * "ready to sell" dots — cost · photos · stock · Arabic — from the same check
 * the product editor uses (`src/lib/admin/product-readiness.ts`). The owner's
 * rule: they **warn**, they never stop a bottle going live.
 *
 * Archive moved off this list into the product (Visibility), so it can no
 * longer be clicked by mistake beside Edit. Archived products have their own
 * filter instead of mixing with live ones.
 */

export const dynamic = "force-dynamic";

type Show = "" | "perfume" | "mist" | "set" | "attention" | "archived";
const SHOWS: readonly Show[] = ["", "perfume", "mist", "set", "attention", "archived"];

const LEVEL_DOT: Record<ReadinessCheck["level"], string> = {
  ok: "bg-success",
  warn: "bg-warning",
  missing: "bg-danger",
};

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

function readShow(value: string | string[] | undefined): Show {
  const raw = Array.isArray(value) ? value[0] : value;
  return SHOWS.find((show) => show === raw) ?? "";
}

function visible(product: ProductOverview, show: Show): boolean {
  if (show === "archived") return product.isArchived;
  if (product.isArchived) return false;
  if (show === "attention") return needsAttention(product.checks);
  if (show === "") return true;
  return product.kind === show;
}

function StockChip({ count }: { count: number }) {
  if (count <= 0) return <span className={`${CHIP} border-danger/40 text-danger`}>Sold out</span>;
  if (count < 3) return <span className={`${CHIP} border-warning/40 text-warning`}>{count} left</span>;
  return <span className="tabular-nums text-ground">{count}</span>;
}

export default async function AdminProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";
  const basePath = localizePath(activeLocale, "/admin/products");

  const term = searchTerm(query);
  const show = readShow(query.show);
  const all = await listProductOverview();

  const live = all.filter((product) => !product.isArchived);
  const count = (predicate: (product: ProductOverview) => boolean) => live.filter(predicate).length;

  const products = all
    .filter((product) => visible(product, show))
    .filter((product) => matchesTerm(term, [product.name, product.slug, product.sku, product.collectionName, product.typeLine]));

  return (
    <>
      <AdminPageHeader
        title="Products"
        description={`${live.length} live${all.length > live.length ? ` · ${all.length - live.length} archived` : ""}. The dots show what each bottle still needs: cost · photos · stock · Arabic.`}
        action={
          <AdminLinkButton href={`${basePath}/new`}>
            <Plus size={13} strokeWidth={1.25} />
            New product
          </AdminLinkButton>
        }
      />

      <AdminSearch placeholder="Name, SKU, collection or type" label="Search products by name, SKU, collection or type" />

      <FilterChips
        basePath={basePath}
        param="show"
        active={show}
        query={query}
        chips={[
          { value: "", label: "All", count: live.length },
          { value: "perfume", label: "Perfumes", count: count((product) => product.kind === "perfume") },
          { value: "mist", label: "Mists", count: count((product) => product.kind === "mist") },
          { value: "set", label: "Sets & gifts", count: count((product) => product.kind === "set") },
          { value: "attention", label: "Needs attention", count: count((product) => needsAttention(product.checks)) },
          { value: "archived", label: "Archived", count: all.length - live.length },
        ]}
      />

      {products.length === 0 ? (
        <AdminEmpty
          message={
            term.length > 0
              ? `Nothing matches “${term}”.`
              : show === "attention"
                ? "Every live product is ready to sell."
                : show === "archived"
                  ? "Nothing is archived."
                  : "No products yet."
          }
          action={
            term.length > 0 || show !== "" ? undefined : (
              <AdminLinkButton href={`${basePath}/new`}>Create the first product</AdminLinkButton>
            )
          }
        />
      ) : (
        <AdminTable
          headers={["Product", "Collection", "Price", "Cost · margin", "Stock", "Ready", "Shop", { label: "Edit", hidden: true }]}
        >
          {products.map((product) => {
            const href = `${basePath}/${product.slug}`;
            const gaps = product.checks.filter((check) => check.level !== "ok");
            return (
              <AdminRow key={product.slug}>
                <AdminCell>
                  <AdminLink href={href} className="flex min-w-0 items-center gap-3 text-ground no-underline">
                    {product.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a 48×60 admin thumbnail; next/image would proxy Cloudinary for nothing
                      <img
                        src={product.photo}
                        alt=""
                        width={40}
                        height={50}
                        loading="lazy"
                        className="h-[50px] w-10 shrink-0 rounded-md bg-stone object-cover"
                      />
                    ) : (
                      <span aria-hidden="true" className="flex h-[50px] w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-danger/40 text-[9px] text-danger">
                        No photo
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-[14px]">{product.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-ground-muted">{product.typeLine}</span>
                      <span dir="ltr" className="block truncate text-[10px] text-ground-subtle">{product.sku}</span>
                    </span>
                  </AdminLink>
                </AdminCell>
                <AdminCell muted>{product.collectionName}</AdminCell>
                <AdminCell>
                  <span className="whitespace-nowrap tabular-nums">{egp(product.priceInCents)}</span>
                </AdminCell>
                <AdminCell>
                  {product.costInCents === null ? (
                    <span className={`${CHIP} border-danger/40 text-danger`}>No cost</span>
                  ) : (
                    <span className="whitespace-nowrap tabular-nums">
                      {egp(product.costInCents)}
                      <span className="ms-1.5 text-success">{product.marginPercent}%</span>
                    </span>
                  )}
                </AdminCell>
                <AdminCell>
                  <StockChip count={product.inventoryOnline} />
                </AdminCell>
                <AdminCell>
                  <span
                    className="flex items-center gap-1"
                    title={gaps.length === 0 ? "Ready to sell" : gaps.map((check) => check.detail).join("\n")}
                  >
                    {product.checks.map((check) => (
                      <span key={check.key} aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${LEVEL_DOT[check.level]}`} />
                    ))}
                    <span className="sr-only">
                      {gaps.length === 0 ? "Ready to sell" : `Needs: ${gaps.map((check) => check.label).join(", ")}`}
                    </span>
                  </span>
                  {gaps.length > 0 ? (
                    <span className="mt-1 block max-w-[11rem] truncate text-[10px] text-ground-muted">
                      {gaps.map((check) => check.label).join(" · ")}
                    </span>
                  ) : null}
                </AdminCell>
                <AdminCell>
                  {product.isArchived ? (
                    <span className={`${CHIP} border-ground-border text-ground-muted`}>Archived</span>
                  ) : (
                    <span className={`${CHIP} border-success/40 text-success`}>Live</span>
                  )}
                </AdminCell>
                <AdminCell>
                  <AdminLink
                    href={href}
                    className="inline-flex h-9 items-center rounded-lg border border-ground-border px-3 text-[12px] text-ground no-underline hover:border-gold/40"
                  >
                    Edit
                  </AdminLink>
                </AdminCell>
              </AdminRow>
            );
          })}
        </AdminTable>
      )}
    </>
  );
}
