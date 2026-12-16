import Link from "@/src/components/admin/AdminLink";
import { notFound } from "next/navigation";

import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import ProductEditor from "@/src/components/admin/ProductEditor";
import ProductForm from "@/src/components/admin/ProductForm";
import { productReadiness } from "@/src/lib/admin/product-readiness";
import ProductImageEditor from "@/src/components/admin/ProductImageEditor";
import ProductStoryEditor from "@/src/components/admin/ProductStoryEditor";
import { getAdminProductStory, listIngredientOptions } from "@/src/services/admin/story";
import { AdminNotice } from "@/src/components/admin/fields";
import StatusToggle from "@/src/components/admin/StatusToggle";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { hasDetailPage, productHref } from "@/src/lib/routes";
import { getAdminProduct, getAdminProductScentProfileSlugs, listAdminCollections } from "@/src/services/admin/catalog";
import { requireAdmin } from "@/src/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale, slug }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";

  const [product, collections, dictionary, scentProfileSlugs] = await Promise.all([
    getAdminProduct(slug),
    listAdminCollections(),
    getDictionary(activeLocale),
    getAdminProductScentProfileSlugs(slug),
  ]);

  if (!product) notFound();

  const collection = collections.find((entry) => entry.slug === product.collectionSlug);

  /*
   * Both facts come from `src/lib/routes.ts` rather than from a `kind ===
   * "FRAGRANCE"` test written out again here. That local copy of the rule went
   * stale the moment body care and home fragrance gained `/ritual/[slug]`: an
   * editor would have been left with no way to preview a page that exists.
   *
   * A product whose collection could not be resolved gets no link, since there
   * is no kind to route on.
   */
  const linkable = collection ? { slug: product.slug, collectionKind: collection.kind } : null;
  const storefrontHref = linkable && hasDetailPage(linkable) ? productHref(linkable) : null;

  return (
    <>
      <AdminBackLink href={localizePath(isLocale(locale) ? locale : "en", "/admin/products")}>Products</AdminBackLink>
      <AdminPageHeader
        title={product.name}
        description={product.isArchived ? "Archived — not visible anywhere on the storefront." : undefined}
        action={
          storefrontHref ? (
            <Link
              href={localizePath(activeLocale, storefrontHref)}
              className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted transition-colors duration-300 hover:text-ground-accent"
            >
              View on storefront ↗
            </Link>
          ) : null
        }
      />

      {query.gallery === "save-failed" ? (
        <div className="mb-6 max-w-3xl">
          <AdminNotice tone="error">{dictionary.adminProduct.gallerySaveFailed}</AdminNotice>
        </div>
      ) : null}

      {/*
        Tabs and one Save bar (Stage 8.2, prompts/admin-catalogue-redesign.md).
        Each block below is tagged with its tab; see ProductEditor.
      */}
      <ProductEditor
        photoCount={product.images.length}
        showScent={product.productType !== "BOX" && product.productType !== "GIFT"}
        checks={productReadiness({
          costInCents: product.costInCents,
          inventoryOnline: product.inventoryOnline,
          imageCount: product.images.length,
          textPairs: [
            { label: "subtitle", en: product.subtitle, ar: product.subtitle_ar },
            { label: "description", en: product.description, ar: product.description_ar },
            { label: "story", en: product.story, ar: product.story_ar },
            { label: "format line", en: product.format, ar: product.format_ar },
            { label: "badge", en: product.badge, ar: product.badge_ar },
          ],
          listPairs: [
            { label: "top notes", en: product.topNotes, ar: product.topNotes_ar },
            { label: "heart notes", en: product.heartNotes, ar: product.heartNotes_ar },
            { label: "base notes", en: product.baseNotes, ar: product.baseNotes_ar },
            { label: "set contents", en: product.includes, ar: product.includes_ar },
          ],
        })}
      >
      <ProductForm product={product} collections={collections} locale={activeLocale} scentProfileSlugs={scentProfileSlugs} embedded />

      <section data-tab="photos" className="mt-10 max-w-3xl">
        <h2 className="mb-2 font-heading text-[10px] uppercase tracking-[0.25em] text-ground-accent">
          Gallery
        </h2>
        <p className="mb-6 max-w-xl text-[11px] leading-relaxed text-ground-muted">
          The primary image is what every grid card shows. Order is the order
          the detail page displays them in.
        </p>

        <ProductImageEditor productSlug={product.slug} images={product.images} productName={product.name} embedded />
      </section>

      {/* Perfumes and mists share one page shape (`<ProductDetail>`), so both
          carry the story: materials, film, and the bottle in the bottom bar. */}
      {collection?.kind === "FRAGRANCE" || collection?.kind === "BODY" ? (
        <section className="mt-10 max-w-3xl border-t border-ground-border pt-10">
          <h2 data-tab="untabbed" className="mb-2 font-heading text-[10px] uppercase tracking-[0.25em] text-ground-accent">
            Story &amp; media
          </h2>
          <p data-tab="scent photos" className="mb-6 max-w-xl text-[11px] leading-relaxed text-ground-muted">
            The three materials (Scent), the film and the bottle cut-out (Photos &amp; film) on this product&apos;s
            page. Anything left empty is simply not shown.
          </p>
          <ProductStoryEditor
            productSlug={product.slug}
            initial={await getAdminProductStory(product.slug)}
            ingredients={await listIngredientOptions()}
            embedded
          />
        </section>
      ) : null}

      <section data-tab="visibility" className="mt-10 max-w-3xl border-t border-ground-border pt-8">
        <h2 className="font-heading text-[10px] uppercase tracking-[0.25em] text-danger/70">
          Availability
        </h2>
        <p className="mt-3 mb-5 max-w-xl text-[11px] leading-relaxed text-ground-muted">
          Archiving removes this product from every grid and 404s its detail
          page. Nothing is deleted, and it can be restored from here (Products →
          Archived). Takes effect at once — it is not part of Save.
        </p>

        <StatusToggle
          kind="product-archive"
          slug={product.slug}
          isOn={!product.isArchived}
          onLabel="Archive product"
          offLabel="Restore product"
          confirmLabel="Click again to confirm"
        />
      </section>
      </ProductEditor>
    </>
  );
}
