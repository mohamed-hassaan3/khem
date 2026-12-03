/**
 * The story chapter: the perfume's one-line description set large, then its
 * story (prompts/pdp-materials-story.md, Stage B). Both are the product's own
 * fields — nothing here is written for the page.
 */
export default function ProductStoryBand({
  id,
  eyebrow,
  description,
  story,
}: {
  id: string;
  eyebrow: string;
  description: string;
  story: string | null;
}) {
  const paragraphs = (story ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <section id={id} className="scroll-mt-[calc(var(--chrome-h,3.5rem)+3.25rem)] px-4 py-16 text-center sm:px-8 lg:py-28">
      <div className="mx-auto grid max-w-3xl justify-items-center gap-6">
        <p className="text-[10px] uppercase tracking-[0.28em] text-ground-accent">{eyebrow}</p>
        <p className="font-heading text-[clamp(1.6rem,3.6vw,2.8rem)] font-normal leading-snug" dir="auto">
          {description}
        </p>
        <span className="h-px w-22 bg-ground-accent" aria-hidden="true" />
        {paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 32)} className="max-w-[60ch] text-[15px] leading-relaxed text-ground-muted" dir="auto">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
