import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import AdminCard from "@/src/components/admin/AdminCard";
import ContentRowsEditor from "@/src/components/admin/ContentRowsEditor";
import SaveAllFrame from "@/src/components/admin/SaveAllFrame";
import {
  createCraftQuote,
  createCraftStat,
  createCraftStep,
  deleteCraftQuote,
  deleteCraftStat,
  deleteCraftStep,
  updateCraftQuote,
  updateCraftStat,
  updateCraftStep,
} from "@/src/actions/admin/content";
import {
  listAdminCraftQuotes,
  listAdminCraftStats,
  listAdminCraftSteps,
} from "@/src/services/admin/content";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * /craftsmanship, section by section.
 *
 * The craft *pillars* are deliberately not here: that table feeds the home
 * page, not this one, and it now sits under Content → Landing Page. Grouping by
 * the page a row appears on is the whole point of this arrangement — a table
 * called `CraftPillar` on a screen called Craftsmanship would be grouping by
 * name.
 */
export const dynamic = "force-dynamic";

export default async function AdminCraftsmanshipContentPage() {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();


  const [steps, stats, quotes] = await Promise.all([
    listAdminCraftSteps(),
    listAdminCraftStats(),
    listAdminCraftQuotes(),
  ]);

  return (
    <>

      <AdminPageHeader
        title="Craftsmanship"
        description="The atelier stages, the figures and the perfumer's quote on /craftsmanship. Open a row to edit it, move it with the arrows, then save once."
      />

      <SaveAllFrame noun="item">
      <div className="max-w-4xl space-y-6">

      <AdminCard title={<>Atelier stages</>} hint={<>The numbered process on /craftsmanship. One photograph serves both languages — only its description changes.</>}>

        <ContentRowsEditor
          rows={steps}
          headingField="title"
          leadField="number"
          entityLabel="stage"
          emptyMessage="No atelier stages. The craftsmanship page renders its process empty until one is added."
          onCreate={createCraftStep}
          onUpdate={updateCraftStep}
          onDelete={deleteCraftStep}
          fields={[
            { name: "number", label: "Ordinal", hint: "01, 02 — no Arabic twin." },
            { name: "title", label: "Title" },
            { name: "title_ar", label: "Title — Arabic", isTranslation: true },
            { name: "subtitle", label: "Gold line", hint: "The italic line under the title." },
            { name: "subtitle_ar", label: "Gold line — Arabic", isTranslation: true },
            { name: "body", label: "Body", kind: "textarea" },
            { name: "body_ar", label: "Body — Arabic", kind: "textarea", isTranslation: true },
            { name: "imageUrl", label: "Image URL" },
            { name: "imageAlt", label: "Alt text" },
            { name: "imageAlt_ar", label: "Alt text — Arabic", isTranslation: true },
          ]}
        />
      </AdminCard>

      <AdminCard title={<>Craft figures</>} hint={<>The stat band on /craftsmanship. Leave the Arabic figure empty for anything like &ldquo;300+&rdquo; or &ldquo;100%&rdquo;, which reads the same in both scripts.</>}>

        <ContentRowsEditor
          rows={stats}
          headingField="label"
          leadField="value"
          entityLabel="figure"
          emptyMessage="No figures. The stat band is hidden until one is added."
          onCreate={createCraftStat}
          onUpdate={updateCraftStat}
          onDelete={deleteCraftStat}
          fields={[
            { name: "value", label: "Figure", hint: "300+, 100%, 24" },
            { name: "value_ar", label: "Figure — Arabic", isTranslation: true },
            { name: "label", label: "Label" },
            { name: "label_ar", label: "Label — Arabic", isTranslation: true },
          ]}
        />
      </AdminCard>

      <AdminCard title={<>Perfumer&rsquo;s quote</>} hint={<>/craftsmanship prints the first published quote by sort order. Unpublishing one hides it from the site entirely — the row stays here, and only this screen can still see it.</>}>

        <ContentRowsEditor
          rows={quotes}
          headingField="author"
          entityLabel="quote"
          emptyMessage="No quotes. The craftsmanship page omits the section until one is published."
          onCreate={createCraftQuote}
          onUpdate={updateCraftQuote}
          onDelete={deleteCraftQuote}
          fields={[
            { name: "quote", label: "Quote", kind: "textarea" },
            { name: "quote_ar", label: "Quote — Arabic", kind: "textarea", isTranslation: true },
            { name: "author", label: "Author" },
            { name: "author_ar", label: "Author — Arabic", isTranslation: true },
            { name: "authorTitle", label: "Role" },
            { name: "authorTitle_ar", label: "Role — Arabic", isTranslation: true },
            {
              name: "isPublished",
              label: "Published",
              kind: "toggle",
              hint: "Unpublished quotes are invisible to the public site.",
            },
          ]}
        />
      </AdminCard>
      </div>
      </SaveAllFrame>
    </>
  );
}
