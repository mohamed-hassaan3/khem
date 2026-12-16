
import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import IngredientForm from "@/src/components/admin/IngredientForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * A new material.
 *
 * The perfumes it appears in are not on this screen: `"IngredientUsage"` rows
 * point at an id that does not exist until the material is saved, so the form
 * hands over to the edit page the moment it is.
 */
export const dynamic = "force-dynamic";

export default async function NewIngredientPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/content/ingredients")}>All ingredients</AdminBackLink>

      <AdminPageHeader
        title="Add a material"
        description="Once saved, you can say which perfumes it is printed on."
      />

      <IngredientForm ingredient={null} locale={activeLocale} />
    </>
  );
}
