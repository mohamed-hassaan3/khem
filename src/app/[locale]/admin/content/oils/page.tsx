import { AdminBackLink, AdminPageHeader } from "@/src/components/admin/AdminTable";
import { AdminNotice } from "@/src/components/admin/fields";
import OilsStoryForm from "@/src/components/admin/OilsStoryForm";
import { requireAdmin } from "@/src/lib/admin/auth";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { getAdminOilsStory } from "@/src/services/admin/story";

export const dynamic = "force-dynamic";

export default async function AdminOilsPage({ params }: { params: Promise<{ locale: string }> }) {
  await requireAdmin();
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const story = await getAdminOilsStory();

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/content")}>Content</AdminBackLink>
      <AdminPageHeader
        title="Natural oils"
        description="The block every perfume page closes on: what is inside the bottle, and the journey from flower to flacon. Never name the supplier — speak of a perfumery-oil house in Grasse."
      />
      {story ? (
        <OilsStoryForm initial={story} />
      ) : (
        <AdminNotice tone="warning">The natural-oils block is not in the database yet — apply migration 0086.</AdminNotice>
      )}
    </>
  );
}
