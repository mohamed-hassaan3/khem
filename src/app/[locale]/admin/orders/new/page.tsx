import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import OrderForm from "@/src/components/admin/OrderForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listAdminProducts } from "@/src/services/admin/catalog";
import { listDeliverySettings } from "@/src/services/admin/settings";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * Recording a sale that happened at the boutique.
 *
 * The product list is fetched here and handed down: the form is a Client
 * Component, and a client that could query the catalog itself would be a
 * client holding a key. Archived products are filtered out — the database
 * refuses to sell one anyway, and offering it in the dropdown would be an
 * invitation to an error.
 */

export const dynamic = "force-dynamic";

/** A prefill value from the URL: a short plain string, or nothing. */
function prefill(value: string | string[] | undefined, max: number): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" && raw.length <= max ? raw.trim() : "";
}

export default async function NewOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale }, query] = await Promise.all([params, searchParams]);
  // "Phone order" on a person's page carries who it is for. Only prefills the
  // form — the action validates every field again on save.
  const initialCustomer = {
    name: prefill(query.name, 120),
    email: prefill(query.email, 200),
    phone: prefill(query.phone, 40),
  };
  const activeLocale = isLocale(locale) ? locale : "en";

  /*
   * Both channels' terms travel with the form for the same reason the products
   * do: the channel select changes which set applies, and a client that could
   * read `"DeliverySetting"` itself would be a client holding a key. Two rows is
   * a smaller payload than one round trip.
   */
  const delivery = await listDeliverySettings();

  const products = (await listAdminProducts())
    .filter((product) => !product.isArchived)
    .map((product) => ({
      slug: product.slug,
      name: product.name,
      priceInCents: product.priceInCents,
      inventory: product.inventory,
    }));

  return (
    <>
      <AdminBackLink href={localizePath(isLocale(locale) ? locale : "en", "/admin/orders")}>Orders</AdminBackLink>
      <AdminPageHeader
        title="Phone / WhatsApp order"
        description="For an order a customer places by phone or WhatsApp. Prices come from the catalogue, not from this form, and the units come off the online stock the moment it saves."
      />

      <OrderForm
        locale={activeLocale}
        products={products}
        deliveryTerms={delivery}
        initialCustomer={initialCustomer}
      />
    </>
  );
}
