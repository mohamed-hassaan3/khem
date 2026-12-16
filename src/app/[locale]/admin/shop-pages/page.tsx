import AdminLink from "@/src/components/admin/AdminLink";
import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { countMerchPageProducts, listAdminMerchPages, listAdminProducts } from "@/src/services/admin/catalog";

/**
 * Website → Shop pages (Stage 8.4, prompts/admin-catalogue-redesign.md).
 *
 * The shop's own pages that are not a collection: Best Sellers and the
 * All-collections overview (the `MerchPage` rows, edited at
 * `/admin/collections/<slug>` as before — same URLs), and New arrivals, which
 * lists every product tagged "New arrival". They used to sit in the
 * Collections list and looked like ranges; they are website pages.
 */

export const dynamic = "force-dynamic";

export default async function ShopPagesPage({ params }: { params: Promise<{ locale: string }> }) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [pages, counts, products] = await Promise.all([listAdminMerchPages(), countMerchPageProducts(), listAdminProducts()]);
  const newArrivals = products.filter((product) => !product.isArchived && product.tags.includes("NEW_ARRIVAL")).length;

  const cards = [
    ...pages.map((page) => ({
      key: page.slug,
      title: page.name,
      url: `/collections/${page.slug}`,
      detail:
        page.slug === "best-sellers"
          ? `${counts["best-sellers"] ?? 0} bottles right now — chosen from the last 90 days of sales, topped up by products marked Bestseller.`
          : "The overview of every collection at /collections.",
      arabic: Boolean(page.name_ar && page.description_ar),
      href: localizePath(activeLocale, `/admin/collections/${page.slug}`),
      action: "Edit words and photo",
    })),
    {
      key: "new-arrival",
      title: "New arrivals",
      url: "/new-arrival",
      detail: `${newArrivals} ${newArrivals === 1 ? "product" : "products"} tagged New arrival. Tag a product in its Visibility tab; the home page's featured band is set under Home page.`,
      arabic: true,
      href: localizePath(activeLocale, "/admin/products"),
      action: "Open products",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Shop pages"
        description="The shop's own pages that are not a collection. Their wording, photograph and links are set here; which bottles they show follows from sales and product tags."
      />

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <li key={card.key} className="flex flex-col gap-2 rounded-xl border border-ground-border bg-stone/60 p-5">
            <p className="font-heading text-[18px] tracking-[0.06em] text-ground">{card.title}</p>
            <p dir="ltr" className="text-[12px] text-ground-subtle">{card.url}</p>
            <p className="text-[13px] leading-relaxed text-ground-muted">{card.detail}</p>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-ground-border pt-3">
              <span
                className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] ${
                  card.arabic ? "border-success/40 text-success" : "border-warning/40 text-warning"
                }`}
              >
                {card.arabic ? "English + Arabic" : "Arabic missing"}
              </span>
              <AdminLink href={card.href} className="text-[12px] text-ground-accent">
                {card.action} →
              </AdminLink>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
