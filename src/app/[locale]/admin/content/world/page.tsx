import { ArrowRight } from "lucide-react";

import AdminLink from "@/src/components/admin/AdminLink";
import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { needsArabic } from "@/src/lib/admin/arabic-gap";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import {
  listAdminBrandValues,
  listAdminCraftQuotes,
  listAdminCraftStats,
  listAdminCraftSteps,
  listAdminIngredients,
  listAdminMissionStatements,
  listAdminTestimonials,
  listAdminTimeline,
} from "@/src/services/admin/content";
import { listAdminArticles } from "@/src/services/admin/journal";

/**
 * Story pages — each page as a card with its health (Stage 9.1,
 * prompts/admin-website-redesign.md, mockup A).
 *
 * What a card says is counted from the rows themselves: how many entries the
 * page holds and how many English texts have no Arabic beside them. A figure
 * such as "300+" has no letters, reads the same in both scripts and is not
 * counted — the same rule the row editor uses.
 *
 * Two routes predate this arrangement — Ingredients under
 * `/admin/content/ingredients`, Journal at `/admin/journal`. Neither moved.
 */
export const dynamic = "force-dynamic";

const CHIP = "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px]";

type Row = Record<string, unknown>;

/** English texts with words and no Arabic twin, across rows. */
function arabicGaps(rows: readonly Row[]): number {
  let gaps = 0;
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!key.endsWith("_ar")) continue;
      const english = row[key.slice(0, -3)];
      const arabic = row[key];
      if (!needsArabic(english)) continue;
      if (typeof arabic === "string" && arabic.trim() !== "") continue;
      if (Array.isArray(arabic) && arabic.length > 0) continue;
      gaps += 1;
    }
  }
  return gaps;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export default async function AdminWorldPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const href = (path: string) => localizePath(activeLocale, path);

  const [timeline, values, steps, stats, quotes, ingredients, statements, testimonials, articles] = await Promise.all([
    listAdminTimeline(),
    listAdminBrandValues(),
    listAdminCraftSteps(),
    listAdminCraftStats(),
    listAdminCraftQuotes(),
    listAdminIngredients(),
    listAdminMissionStatements(),
    listAdminTestimonials(),
    listAdminArticles(),
  ]);

  const published = articles.filter((article) => article.isPublished);
  const shownVoices = testimonials.filter((voice) => voice.isPublished);

  const cards: { title: string; path: string; publicPath: string | null; summary: string; note: string; gaps: number }[] = [
    {
      title: "Heritage",
      path: "/admin/content/heritage",
      publicPath: "/heritage",
      summary: `${plural(timeline.length, "timeline entry", "timeline entries")} · ${plural(values.length, "value")}`,
      note: "The story from Kyphi to today, and the values beneath it.",
      gaps: arabicGaps([...timeline, ...values] as Row[]),
    },
    {
      title: "Craftsmanship",
      path: "/admin/content/craftsmanship",
      publicPath: "/craftsmanship",
      summary: `${plural(steps.length, "stage")} · ${plural(stats.length, "figure")} · ${plural(quotes.length, "quote")}`,
      note: "How a KHEM bottle is made.",
      gaps: arabicGaps([...steps, ...stats, ...quotes] as Row[]),
    },
    {
      title: "Ingredients",
      path: "/admin/content/ingredients",
      publicPath: "/ingredients",
      summary: plural(ingredients.length, "ingredient"),
      note: "Each with its photograph, origin and the perfumes it is in.",
      gaps: arabicGaps(ingredients as Row[]),
    },
    {
      title: "Journal",
      path: "/admin/journal",
      publicPath: "/journal",
      summary: `${published.length} published · ${plural(articles.length - published.length, "draft")}`,
      note: "Articles: write, publish, feature.",
      gaps: arabicGaps(articles as Row[]),
    },
    {
      title: "About KHEM",
      path: "/admin/content/about",
      publicPath: "/about",
      summary: plural(statements.length, "statement"),
      note: "Mission and vision.",
      gaps: arabicGaps(statements as Row[]),
    },
    {
      title: "Testimonials",
      path: "/admin/content/world/testimonials",
      publicPath: null,
      summary: testimonials.length === 0 ? "None yet" : `${shownVoices.length} shown · ${testimonials.length - shownVoices.length} hidden`,
      note: "Customer words on the home page. The band stays hidden until one is shown.",
      gaps: arabicGaps(testimonials as Row[]),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Story pages"
        description="The pages that tell the house's story. Open one to edit it; each card says how complete it is."
      />

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <li key={card.path}>
            <AdminLink
              href={href(card.path)}
              className="group flex h-full flex-col gap-3 rounded-xl border border-ground-border bg-stone/60 p-5 text-ground no-underline transition-colors duration-300 hover:border-gold/40"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-heading text-[13px] uppercase tracking-[0.16em]">{card.title}</span>
                <ArrowRight size={15} strokeWidth={1.25} aria-hidden="true" className="text-ground-accent transition-transform duration-300 group-hover:translate-x-0.5 rtl:rotate-180" />
              </span>
              <span className="text-[15px]">{card.summary}</span>
              <span className="text-[12px] leading-relaxed text-ground-muted">{card.note}</span>
              <span className="mt-auto flex flex-wrap gap-1.5 pt-1">
                {card.gaps === 0 ? (
                  <span className={`${CHIP} border-success/40 text-success`}>English + Arabic</span>
                ) : (
                  <span className={`${CHIP} border-warning/40 text-warning`}>Arabic: {card.gaps} missing</span>
                )}
                {card.publicPath ? <span className={`${CHIP} border-ground-border text-ground-muted`}>{card.publicPath}</span> : null}
              </span>
            </AdminLink>
          </li>
        ))}
      </ul>
    </>
  );
}
