/**
 * A titled card — the Desk's form section (Stage 8.6,
 * prompts/admin-catalogue-redesign.md).
 *
 * `tab` is for the tabbed product page (ProductEditor hides cards of other
 * tabs); everywhere else leave it out.
 */
export default function AdminCard({
  title,
  hint,
  tab,
  children,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  tab?: string;
  children: React.ReactNode;
}) {
  return (
    <section data-tab={tab} className="space-y-4 rounded-xl border border-ground-border bg-stone/40 p-4 sm:p-5">
      <header>
        <h3 className="font-heading text-[13px] uppercase tracking-[0.16em] text-ground">{title}</h3>
        {hint ? <p className="mt-1 text-[12px] leading-relaxed text-ground-muted">{hint}</p> : null}
      </header>
      {children}
    </section>
  );
}
