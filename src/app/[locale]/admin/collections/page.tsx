import { Plus } from "lucide-react";

import AdminLink from "@/src/components/admin/AdminLink";
import AdminSearch from "@/src/components/admin/AdminSearch";
import { AdminEmpty, AdminLinkButton, AdminPageHeader } from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { matchesTerm, searchTerm } from "@/src/lib/admin/filter";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listAdminCategories, listAdminCollections, listAdminProducts } from "@/src/services/admin/catalog";
import { thumbnail } from "@/src/services/admin/product-overview";

/**
 * Collections — the ranges, as cards.
 *
 * (prompts/admin-catalogue-redesign.md, Stage 8.4, mockup E.) A collection is
 * a range of bottles with one story; it stands on one shelf (its category).
 * Each card shows its photograph, shelf, how many live bottles it holds,
 * whether it is on the home page, and whether its Arabic is complete.
 *
 * The two shop pages that used to sit in this list (Best Sellers and the
 * All-collections overview) are website pages, not ranges; they moved to
 * Website → Shop pages. Their editors and URLs are unchanged.
 */

export const dynamic = "force-dynamic";

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

export default async function AdminCollectionsPage({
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
  const basePath = localizePath(activeLocale, "/admin/collections");

  const term = searchTerm(query);
  const [collections, categories, products] = await Promise.all([
    listAdminCollections(),
    listAdminCategories(),
    listAdminProducts(),
  ]);

  const shelfName = new Map(categories.map((category) => [category.slug, category.name]));
  const liveCount = new Map<string, number>();
  for (const product of products) {
    if (product.isArchived) continue;
    liveCount.set(product.collectionSlug, (liveCount.get(product.collectionSlug) ?? 0) + 1);
  }

  const shown = collections
    .filter((collection) => matchesTerm(term, [collection.name, collection.slug, collection.name_ar, shelfName.get(collection.categorySlug) ?? null]))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <AdminPageHeader
        title="Collections"
        description="A collection is a range of bottles with one story — Signature, Noir, Gemstone. It stands on one shelf (a category), which decides how its goods are sold."
        action={
          <AdminLinkButton href={`${basePath}/new`}>
            <Plus size={13} strokeWidth={1.25} />
            New collection
          </AdminLinkButton>
        }
      />

      <AdminSearch placeholder="Name or shelf" label="Search collections by name or shelf" />

      {shown.length === 0 ? (
        <AdminEmpty message={term.length > 0 ? `Nothing matches “${term}”.` : "No collections yet."} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((collection) => {
            const image = thumbnail(collection.cardUrl ?? collection.bannerUrl)?.replace("c_fill,w_96,h_120", "c_fill,w_720,h_360");
            const arabicGaps = [
              [collection.name, collection.name_ar],
              [collection.description, collection.description_ar],
              [collection.subdescription, collection.subdescription_ar],
              [collection.bannerAlt, collection.bannerAlt_ar],
              [collection.cardAlt, collection.cardAlt_ar],
            ].filter(([en, ar]) => (en ?? "").trim() !== "" && (ar ?? "").trim() === "").length;
            const count = liveCount.get(collection.slug) ?? 0;

            return (
              <li key={collection.slug}>
                <AdminLink
                  href={`${basePath}/${collection.slug}`}
                  className="group block overflow-hidden rounded-xl border border-ground-border bg-stone/60 text-ground no-underline transition-colors duration-300 hover:border-gold/40"
                >
                  <span className="relative block h-36 overflow-hidden bg-ink">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- an admin card thumbnail from Cloudinary
                      <img src={image} alt="" loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-700 ease-out group-hover:scale-105" />
                    ) : null}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" aria-hidden="true" />
                    <span className="absolute bottom-3 start-4 font-heading text-[18px] tracking-[0.12em] text-[#f3e7cc]">
                      {collection.name}
                    </span>
                  </span>
                  <span className="block space-y-2 px-4 py-3">
                    <span className="flex items-center justify-between gap-3 text-[12px] text-ground-muted">
                      <span>{shelfName.get(collection.categorySlug) ?? collection.categorySlug}</span>
                      <span>
                        {count} {count === 1 ? "bottle" : "bottles"}
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      {arabicGaps === 0 ? (
                        <span className={`${CHIP} border-success/40 text-success`}>English + Arabic</span>
                      ) : (
                        <span className={`${CHIP} border-warning/40 text-warning`}>
                          Arabic: {arabicGaps} missing
                        </span>
                      )}
                      {collection.isFeatured ? <span className={`${CHIP} border-gold/40 text-ground-accent`}>On home page</span> : null}
                      <span className={`${CHIP} border-ground-border text-ground-muted`}>Order {collection.sortOrder}</span>
                    </span>
                  </span>
                </AdminLink>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-8 text-[12px] text-ground-muted">
        Looking for Best Sellers or the All-collections page? They are website pages, under{" "}
        <AdminLink href={localizePath(activeLocale, "/admin/shop-pages")} className="text-ground-accent">
          Website → Shop pages
        </AdminLink>
        .
      </p>
    </>
  );
}
