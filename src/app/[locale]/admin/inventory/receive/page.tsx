import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import DeliveryForm, { type DeliveryProduct } from "@/src/components/admin/DeliveryForm";
import { requireAdmin } from "@/src/lib/admin/auth";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listAdminCollections, listAdminProducts } from "@/src/services/admin/catalog";

/**
 * Stock → Receive a delivery (Stage 8.5, prompts/admin-catalogue-redesign.md).
 *
 * A shipment usually brings many products at once. Instead of opening each
 * product and adding its count, the editor types every arrival on one sheet
 * and saves once. Each line is recorded exactly like "Add stock" on a single
 * product — its own line in Stock history, with the delivery note as reason.
 *
 * Live products only: an archived bottle is not sold, so it is not received
 * here (its own stock page still accepts a count).
 */

export const dynamic = "force-dynamic";

export default async function ReceiveDeliveryPage({ params }: { params: Promise<{ locale: string }> }) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const [products, collections] = await Promise.all([listAdminProducts(), listAdminCollections()]);
  const order = new Map(collections.map((collection) => [collection.slug, collection.sortOrder]));
  const names = new Map(collections.map((collection) => [collection.slug, collection.name]));

  const rows: DeliveryProduct[] = products
    .filter((product) => !product.isArchived)
    .map((product) => ({
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      collection: names.get(product.collectionSlug) ?? product.collectionSlug,
      collectionOrder: order.get(product.collectionSlug) ?? 999,
      onHand: product.inventoryOnline,
    }))
    .sort((a, b) => a.collectionOrder - b.collectionOrder || a.name.localeCompare(b.name));

  return (
    <>
      <AdminPageHeader
        title="Receive a delivery"
        description="Type how many bottles arrived next to each product, then add them all in one save. Each product gets its own line in Stock history."
      />
      <DeliveryForm products={rows} quantitiesHref={localizePath(activeLocale, "/admin/inventory")} />
    </>
  );
}
