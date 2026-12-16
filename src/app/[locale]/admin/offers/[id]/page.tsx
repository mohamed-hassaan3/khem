import { notFound } from "next/navigation";

import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import OfferForm from "@/src/components/admin/OfferForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import {
  listAdminCollections,
  listAdminProducts,
} from "@/src/services/admin/catalog";
import { getOffer } from "@/src/services/admin/offers";
import { requireAdmin } from "@/src/lib/admin/auth";

/** One offer, with its four selections. */
export const dynamic = "force-dynamic";

export default async function EditOfferPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale, id } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [offer, products, collections] = await Promise.all([
    getOffer(id),
    listAdminProducts(),
    listAdminCollections(),
  ]);

  if (!offer) notFound();

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/offers")}>All bundles</AdminBackLink>

      <AdminPageHeader
        title={offer.name}
        description={
          offer.redemptionCount === 0
            ? "Not used yet."
            : `Used ${offer.redemptionCount} ${offer.redemptionCount === 1 ? "time" : "times"}. A refunded order returns its use to both caps.`
        }
      />

      <OfferForm
        offer={offer}
        locale={activeLocale}
        products={products
          .filter((product) => !product.isArchived)
          .map((product) => ({ slug: product.slug, name: product.name }))}
        collections={collections.map((collection) => ({
          slug: collection.slug,
          name: collection.name,
        }))}
      />
    </>
  );
}
