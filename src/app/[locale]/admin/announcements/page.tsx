import Link from "@/src/components/admin/AdminLink";
import { Plus } from "lucide-react";

import {
  AdminCell,
  AdminEmpty,
  AdminLinkButton,
  AdminPageHeader,
  AdminRow,
  AdminTable,
} from "@/src/components/admin/AdminTable";
import MarketingSettingsForm from "@/src/components/admin/MarketingSettingsForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import {
  getAdminMarketingSettings,
  listAdminAnnouncements,
} from "@/src/services/admin/marketing";
import { SHOP_TIME_ZONE } from "@/src/lib/shop-time";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * The announcement bar and the offer popup — the two pieces of house chrome.
 *
 * They share a screen because they share a settings row and because they are the
 * same job: what the house says to somebody who has not bought anything yet.
 * Promotional pricing is a different job and has its own screen.
 *
 * The state column reads the schedule rather than the switch alone: an
 * announcement can be on and still not showing because its window has not opened
 * or has closed, and an editor who cannot see that will conclude the bar is
 * broken.
 */
export const dynamic = "force-dynamic";

function stamp(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date(iso));
}

function state(announcement: {
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}): { label: string; tone: "live" | "muted" | "warning" } {
  if (!announcement.isActive) return { label: "Hidden", tone: "muted" };
  if (announcement.startsAt && new Date(announcement.startsAt) > new Date()) {
    return { label: "Scheduled", tone: "warning" };
  }
  if (announcement.endsAt && new Date(announcement.endsAt) <= new Date()) {
    return { label: "Ended", tone: "muted" };
  }
  return { label: "Showing", tone: "live" };
}

export default async function AdminAnnouncementsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [announcements, settings] = await Promise.all([
    listAdminAnnouncements(),
    getAdminMarketingSettings(),
  ]);

  const basePath = localizePath(activeLocale, "/admin/announcements");

  return (
    <>
      <AdminPageHeader
        title="Announcement bar"
        description="The line above the header on every page. The welcome popup is on Benefits → Welcome gift."
        action={
          <AdminLinkButton href={`${basePath}/new`}>
            <Plus size={13} strokeWidth={1.25} />
            New announcement
          </AdminLinkButton>
        }
      />

      {announcements.length === 0 ? (
        <AdminEmpty
          message="No announcements yet. The bar stays hidden until one is live."
          action={
            <AdminLinkButton href={`${basePath}/new`}>
              Write the first one
            </AdminLinkButton>
          }
        />
      ) : (
        <AdminTable
          headers={[
            "Message",
            "Link",
            "Order",
            "Window",
            "State",
            { label: "Edit", hidden: true },
          ]}
        >
          {announcements.map((announcement) => {
            const shown = state(announcement);

            return (
              <AdminRow key={announcement.id}>
                <AdminCell>
                  <span className="block max-w-md truncate">
                    {announcement.message}
                  </span>
                  {announcement.messageAr ? (
                    <span
                      dir="rtl"
                      className="mt-1 block max-w-md truncate text-[11px] text-ground-muted"
                    >
                      {announcement.messageAr}
                    </span>
                  ) : (
                    <span
                      title="The Arabic site will print the English line"
                      className="mt-1 inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full border border-warning/40 px-2.5 text-[11px] text-warning"
                    >
                      No Arabic
                    </span>
                  )}
                </AdminCell>

                <AdminCell muted>{announcement.href ?? "—"}</AdminCell>
                <AdminCell muted>{announcement.sortOrder}</AdminCell>

                <AdminCell muted>
                  {announcement.startsAt || announcement.endsAt
                    ? `${stamp(announcement.startsAt)} → ${stamp(announcement.endsAt)}`
                    : "Always"}
                </AdminCell>

                <AdminCell>
                  <span
                    className={`inline-block border px-3 py-1 font-heading text-[9px] uppercase tracking-[0.2em] ${
                      shown.tone === "live"
                        ? "border-success/40 text-success"
                        : shown.tone === "warning"
                          ? "border-warning/40 text-warning"
                          : "border-ground-border text-ground-muted"
                    }`}
                  >
                    {shown.label}
                  </span>
                </AdminCell>

                <AdminCell>
                  <Link
                    href={`${basePath}/${announcement.id}`}
                    className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-accent transition-colors duration-300 hover:text-ground-accent"
                  >
                    Edit
                  </Link>
                </AdminCell>
              </AdminRow>
            );
          })}
        </AdminTable>
      )}

      <section className="mt-14">
        <h2 className="mb-6 font-heading text-sm uppercase tracking-[0.2em] text-ground-muted">
          Behaviour
        </h2>

        {settings === null ? (
          <p className="border border-ground-border px-5 py-10 text-center text-[12px] leading-relaxed text-ground-muted">
            The marketing settings row could not be read. Run{" "}
            <code className="text-ground-accent">npm run db:migrate</code> and reload.
          </p>
        ) : (
          <MarketingSettingsForm
            settings={settings}
            locale={activeLocale}
          />
        )}
      </section>
    </>
  );
}
