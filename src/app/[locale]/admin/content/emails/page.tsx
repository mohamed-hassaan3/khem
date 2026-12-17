import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import EmailBannerEditor from "@/src/components/admin/EmailBannerEditor";
import { requireAdmin } from "@/src/lib/admin/auth";
import type { EmailBannerKey } from "@/src/lib/email/banners";
import { formatShopDate } from "@/src/lib/shop-time";
import { listEmailBanners } from "@/src/services/email-banners";

/**
 * Admin → Content → Emails (prompts/email-banners-admin.md).
 *
 * The photograph at the top of each house letter. Only the letters that carry
 * one are listed: cancelled, refunded, payment not completed, enquiry received
 * and the bag reminder are deliberately quiet and have no photograph to set.
 */
export const dynamic = "force-dynamic";

const LETTERS: Record<EmailBannerKey, { title: string; description: string }> = {
  order_confirmed: { title: "Order confirmed", description: "Sent when an order is placed and paid, or placed with cash on delivery." },
  order_shipped: { title: "On its way", description: "Sent when an order is marked Shipped." },
  order_delivered: { title: "Delivered", description: "Sent when an order is marked Delivered." },
  order_feedback: { title: "A day later", description: "Sent the day after delivery, asking how the fragrance wears." },
  account_welcome: { title: "Welcome to the House", description: "Sent once, when a customer creates an account." },
  invitation: { title: "Private invitation", description: "Sent when the Desk invites someone to open an account." },
  private_code: { title: "A private code", description: "Sent with Give a code, from a customer's page." },
  inner_circle_welcome: { title: "Inner Circle welcome", description: "Sent when someone joins the Inner Circle." },
};

export default async function AdminEmailsContentPage() {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const banners = await listEmailBanners();

  return (
    <>
      <AdminPageHeader
        title="Emails"
        description="The photograph at the top of each letter the house sends. Replace it, describe it, or hide it, then send yourself a test to see it in your inbox."
      />
      <div className="max-w-5xl space-y-6">
        {banners.map((banner) => (
          <EmailBannerEditor
            key={banner.key}
            bannerKey={banner.key}
            title={LETTERS[banner.key].title}
            description={LETTERS[banner.key].description}
            initial={banner.setting}
            lastChanged={
              banner.updatedBy && banner.updatedAt
                ? `Last changed by ${banner.updatedBy} on ${formatShopDate(banner.updatedAt)}.`
                : null
            }
          />
        ))}
      </div>
    </>
  );
}
