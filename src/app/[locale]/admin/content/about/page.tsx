import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import AdminCard from "@/src/components/admin/AdminCard";
import ContentRowsEditor from "@/src/components/admin/ContentRowsEditor";
import SaveAllFrame from "@/src/components/admin/SaveAllFrame";
import {
  createMissionStatement,
  deleteMissionStatement,
  updateMissionStatement,
} from "@/src/actions/admin/content";
import { listAdminMissionStatements } from "@/src/services/admin/content";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * /about, section by section.
 *
 * One editor today, and a page of its own regardless: About KHEM is a page of
 * the public site, and the CMS is arranged by page. A screen that holds one
 * thing is a screen an editor can find.
 */
export const dynamic = "force-dynamic";

export default async function AdminAboutContentPage() {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();


  const statements = await listAdminMissionStatements();

  return (
    <>

      <AdminPageHeader
        title="About KHEM"
        description="The labelled statements on /about. Open one to edit it, move it with the arrows, then save once."
      />

      <SaveAllFrame noun="statement">
      <div className="max-w-4xl space-y-6">

      <AdminCard title={<>Mission statements</>} hint={<>The labelled sections on /about.</>}>

        <ContentRowsEditor
          rows={statements}
          headingField="title"
          leadField="label"
          entityLabel="statement"
          emptyMessage="No mission statements. The about page hides the section until one is added."
          onCreate={createMissionStatement}
          onUpdate={updateMissionStatement}
          onDelete={deleteMissionStatement}
          fields={[
            { name: "label", label: "Label", hint: "Mission, Vision…" },
            { name: "label_ar", label: "Label — Arabic", isTranslation: true },
            { name: "title", label: "Title" },
            { name: "title_ar", label: "Title — Arabic", isTranslation: true },
            { name: "text", label: "Text", kind: "textarea" },
            { name: "text_ar", label: "Text — Arabic", kind: "textarea", isTranslation: true },
          ]}
        />
      </AdminCard>
      </div>
      </SaveAllFrame>
    </>
  );
}
