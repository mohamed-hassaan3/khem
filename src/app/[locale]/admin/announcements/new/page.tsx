
import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import AnnouncementForm from "@/src/components/admin/AnnouncementForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { requireAdmin } from "@/src/lib/admin/auth";

/** A new line for the bar. */
export const dynamic = "force-dynamic";

export default async function NewAnnouncementPage({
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
      <AdminBackLink href={localizePath(activeLocale, "/admin/announcements")}>All announcements</AdminBackLink>

      <AdminPageHeader
        title="New announcement"
        description="One line, in both languages, shown at the top of every page while it is live."
      />

      <AnnouncementForm announcement={null} locale={activeLocale} />
    </>
  );
}
