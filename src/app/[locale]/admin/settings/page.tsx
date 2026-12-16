import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import {
  createContactChannel,
  createSocialProfile,
  deleteContactChannel,
  deleteSocialProfile,
  updateContactChannel,
  updateSocialProfile,
} from "@/src/actions/admin/settings";
import AdminCard from "@/src/components/admin/AdminCard";
import ContentRowsEditor from "@/src/components/admin/ContentRowsEditor";
import DeliverySettingsForm from "@/src/components/admin/DeliverySettingsForm";
import GiftingSettings from "@/src/components/admin/GiftingSettings";
import HouseSettingsForm from "@/src/components/admin/HouseSettingsForm";
import SaveAllFrame from "@/src/components/admin/SaveAllFrame";
import { isLocale } from "@/src/lib/i18n/config";
import {
  getAdminSettings,
  listAdminContactChannels,
  listAdminSocialProfiles,
  listDeliverySettings,
  countTestOrders,
} from "@/src/services/admin/settings";
import { getGiftSettings, getTestMode } from "@/src/services/settings";
import TestModeSettings from "@/src/components/admin/TestModeSettings";
import { canPayTestOrderOnline } from "@/src/lib/paymob/server";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * House settings.
 *
 * Three groups on one screen because they are one job — "what the house says
 * about itself" — and because each is small enough that separate routes would
 * be navigation for its own sake.
 *
 * ## No secret is on this page
 *
 * `supabase/AGENTS.md` §17 requires it, and it is worth saying plainly rather
 * than leaving as an absence: the Paymob keys, the Clerk secret, the Resend key,
 * the Supabase secret key and the connection string live in environment
 * variables. Nothing here reads one, and no action behind it could return one.
 *
 * ## Enquiry subjects are not editable
 *
 * They look like they belong beside the contact channels. They are excluded
 * because the contact form validates its subject against `ENQUIRY_SUBJECTS` in
 * `src/constants/contact.ts` — that value reaches a mail header, so it is
 * checked against something that cannot change without a deploy — and
 * `npm run db:seed`/`db:verify` keep the table and the constant in step. A
 * dashboard that added a subject would break that check the moment somebody
 * used it. See the header of `src/schemas/settings.ts`.
 */
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  void isLocale(locale);

  /*
   * No product list here any more.
   *
   * The featured fragrance moved to Content → Landing Page → New Arrival, which
   * is where the band it controls is configured. The column it writes is
   * unchanged; only its editor moved, so there is still exactly one of it.
   */
  const [settings, delivery, channels, profiles, gifting, testMode, testOrderCount] = await Promise.all([
    getAdminSettings(),
    listDeliverySettings(),
    listAdminContactChannels(),
    listAdminSocialProfiles(),
    getGiftSettings(),
    getTestMode(),
    countTestOrders(),
  ]);

  const sections = [
    { id: "delivery", label: "Delivery & gifts" },
    { id: "emails", label: "Store emails" },
    { id: "contact", label: "Contact page" },
    { id: "social", label: "Social links" },
    { id: "test-mode", label: "Test mode" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Settings"
        description="How the house runs: what delivery costs, gifting, where enquiries arrive, and what the contact page says. Passwords and API keys are never kept here."
      />

      <SaveAllFrame noun="block">
        <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <nav aria-label="Settings sections" className="hidden lg:block">
            <ul className="sticky top-24 space-y-1">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block rounded-lg px-3 py-2 text-[13px] text-ground-muted no-underline transition-colors duration-300 hover:bg-stone hover:text-ground"
                  >
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 max-w-4xl space-y-6">
            <div id="delivery" className="scroll-mt-24">
              <AdminCard
                title="Delivery & gifts — what customers pay"
                hint="The fee is what the bag quotes and the checkout charges; the minimum is what the “Complimentary Delivery” line promises on every product page. Both apply on the next page load after saving."
              >
                <DeliverySettingsForm settings={delivery} />
                <div className="border-t border-ground-border pt-5">
                  <h4 className="mb-1 text-[13px] text-ground">Make it a gift</h4>
                  <p className="mb-4 text-[12px] text-ground-muted">
                    Both are free to the customer. These switches apply the moment you flip them.
                  </p>
                  <GiftingSettings settings={gifting} />
                </div>
              </AdminCard>
            </div>

            <div id="emails" className="scroll-mt-24">
              <AdminCard
                title="Store emails"
                hint="The house address receives the contact form and every Inner Circle signup, so it is checked as a real address before saving."
              >
                <HouseSettingsForm settings={settings} />
              </AdminCard>
            </div>

            <div id="contact" className="scroll-mt-24">
              <AdminCard
                title="Contact page"
                hint="The lines beside the enquiry form on /contact. Line breaks are kept. Leave the link empty for anything that is not a phone number or an email."
              >
                <ContentRowsEditor
                  rows={channels}
                  headingField="label"
                  summaryField="value"
                  entityLabel="contact line"
                  emptyMessage="No contact lines. The panel on /contact stays empty until one is added."
                  onCreate={createContactChannel}
                  onUpdate={updateContactChannel}
                  onDelete={deleteContactChannel}
                  fields={[
                    { name: "label", label: "Label", hint: "Shown in gold beside the value — Boutique, Email, Hours." },
                    { name: "label_ar", label: "Label — Arabic", isTranslation: true },
                    { name: "value", label: "Value", kind: "textarea" },
                    { name: "value_ar", label: "Value — Arabic", kind: "textarea", isTranslation: true, hint: "Leave empty for an email or a number — the English shows." },
                    { name: "href", label: "Link", hint: "mailto:… or tel:… — leave empty for an address or hours." },
                  ]}
                />
              </AdminCard>
            </div>

            <div id="social" className="scroll-mt-24">
              <AdminCard
                title="Social links"
                hint="Shown on /contact and at the foot of every email the house sends — a dead link here is a dead link in somebody’s inbox."
              >
                <ContentRowsEditor
                  rows={profiles}
                  headingField="platform"
                  summaryField="url"
                  entityLabel="social link"
                  emptyMessage="No social links yet."
                  onCreate={createSocialProfile}
                  onUpdate={updateSocialProfile}
                  onDelete={deleteSocialProfile}
                  fields={[
                    { name: "platform", label: "Platform", hint: "Instagram, Pinterest…" },
                    { name: "handle", label: "Handle", hint: "@khemperfumes" },
                    { name: "url", label: "Address", hint: "The full link, starting with https://" },
                  ]}
                />
              </AdminCard>
            </div>

            <div id="test-mode" className="scroll-mt-24">
              <AdminCard
                title="Test mode"
                hint="Test the shop end to end without touching real order numbers or real figures. Only you, signed in, are affected."
              >
                <TestModeSettings enabled={testMode} testOrderCount={testOrderCount} cardTesting={canPayTestOrderOnline()} />
              </AdminCard>
            </div>
          </div>
        </div>
      </SaveAllFrame>
    </>
  );
}
