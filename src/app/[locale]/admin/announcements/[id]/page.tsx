import { notFound } from "next/navigation";

import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import AnnouncementForm from "@/src/components/admin/AnnouncementForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { getAdminAnnouncement } from "@/src/services/admin/marketing";
import { requireAdmin } from "@/src/lib/admin/auth";

/** One line of the bar. */
export const dynamic = "force-dynamic";

export default async function EditAnnouncementPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale, id } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const announcement = await getAdminAnnouncement(decodeURIComponent(id));
  if (!announcement) notFound();

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/announcements")}>All announcements</AdminBackLink>

      <AdminPageHeader
        title="Announcement"
        description={announcement.message}
      />

      <AnnouncementForm announcement={announcement} locale={activeLocale} />
    </>
  );
}
