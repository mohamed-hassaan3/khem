import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import AdminCard from "@/src/components/admin/AdminCard";
import ContentRowsEditor from "@/src/components/admin/ContentRowsEditor";
import SaveAllFrame from "@/src/components/admin/SaveAllFrame";
import {
  createBrandValue,
  createTimelineEvent,
  deleteBrandValue,
  deleteTimelineEvent,
  updateBrandValue,
  updateTimelineEvent,
} from "@/src/actions/admin/content";
import {
  listAdminBrandValues,
  listAdminTimeline,
} from "@/src/services/admin/content";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * /heritage, section by section.
 *
 * The two editors are the ones that used to sit first and third on the old
 * combined Content screen, unchanged — same actions, same services, same
 * fields. What changed is that they are now on the page they feed, so an editor
 * opening Heritage sees the heritage page and nothing else.
 *
 * ## The Arabic columns
 *
 * `supabase/sql/0008_i18n_content.sql` gave both these tables Arabic twins, and
 * the read path resolves them through `resolveText()` — an empty Arabic field
 * falls back to the English text rather than rendering blank. This is where
 * they get filled in.
 */
export const dynamic = "force-dynamic";

export default async function AdminHeritageContentPage() {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();


  const [timeline, values] = await Promise.all([
    listAdminTimeline(),
    listAdminBrandValues(),
  ]);

  return (
    <>

      <AdminPageHeader
        title="Heritage"
        description="The timeline down /heritage and the values panel beneath it. Open a row to edit it, move it with the arrows, then save once. An empty Arabic field shows the English text."
      />

      <SaveAllFrame noun="entry">
      <div className="max-w-4xl space-y-6">

      <AdminCard title={<>Heritage timeline</>} hint={<>The dated moments on /heritage. The year is display text rather than a date, which is why it has an Arabic field of its own — &ldquo;1550 BC&rdquo; becomes &ldquo;1550 ق.م&rdquo; (Latin digits, like every other number on the site).</>}>

        <ContentRowsEditor
          rows={timeline}
          headingField="title"
          leadField="year"
          entityLabel="timeline entry"
          emptyMessage="No timeline entries. The heritage page renders its rail empty until one is added."
          onCreate={createTimelineEvent}
          onUpdate={updateTimelineEvent}
          onDelete={deleteTimelineEvent}
          fields={[
            { name: "year", label: "Year", hint: "Display text — 3000 BC." },
            { name: "year_ar", label: "Year — Arabic", isTranslation: true },
            { name: "title", label: "Title" },
            { name: "title_ar", label: "Title — Arabic", isTranslation: true },
            { name: "description", label: "Description", kind: "textarea" },
            {
              name: "description_ar",
              label: "Description — Arabic",
              kind: "textarea",
              isTranslation: true,
            },
          ]}
        />
      </AdminCard>

      <AdminCard title={<>Brand values</>} hint={<>The values panel further down /heritage.</>}>

        <ContentRowsEditor
          rows={values}
          headingField="title"
          entityLabel="value"
          emptyMessage="No brand values. The heritage page hides the panel until one is added."
          onCreate={createBrandValue}
          onUpdate={updateBrandValue}
          onDelete={deleteBrandValue}
          fields={[
            { name: "title", label: "Title" },
            { name: "title_ar", label: "Title — Arabic", isTranslation: true },
            { name: "description", label: "Description", kind: "textarea" },
            {
              name: "description_ar",
              label: "Description — Arabic",
              kind: "textarea",
              isTranslation: true,
            },
          ]}
        />
      </AdminCard>
      </div>
      </SaveAllFrame>
    </>
  );
}
