import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import ContentRowsEditor from "@/src/components/admin/ContentRowsEditor";
import SaveAllFrame from "@/src/components/admin/SaveAllFrame";
import {
  createTestimonial,
  deleteTestimonial,
  updateTestimonial,
} from "@/src/actions/admin/content";
import { listAdminTestimonials } from "@/src/services/admin/content";
import { requireAdmin } from "@/src/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const testimonials = await listAdminTestimonials();

  return (
    <>
      <AdminPageHeader
        title="Testimonials"
        description="Customer words for the home page band. The band stays hidden until at least one is published — add real customers only."
      />

      <SaveAllFrame noun="testimonial">
      <div className="max-w-4xl space-y-6">
      <ContentRowsEditor
        rows={testimonials}
        headingField="author"
        entityLabel="testimonial"
        emptyMessage="No testimonials. Add the first customer voice below."
        onCreate={createTestimonial}
        onUpdate={updateTestimonial}
        onDelete={deleteTestimonial}
        fields={[
          { name: "quote", label: "Quote", kind: "textarea" },
          { name: "quote_ar", label: "Quote — Arabic", kind: "textarea", isTranslation: true },
          { name: "author", label: "Author" },
          { name: "author_ar", label: "Author — Arabic", isTranslation: true },
          { name: "authorTitle", label: "Author title" },
          { name: "authorTitle_ar", label: "Author title — Arabic", isTranslation: true },
          { name: "isPublished", label: "Published", kind: "toggle", hint: "Published testimonials appear on the home page." },
        ]}
      />
      </div>
      </SaveAllFrame>
    </>
  );
}