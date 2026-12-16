import Link from "@/src/components/admin/AdminLink";
import { Plus } from "lucide-react";

import {
  AdminCell,
  AdminEmpty,
  AdminLinkButton,
  AdminPageHeader,
  AdminRow,
  AdminStatus,
  AdminTable,
} from "@/src/components/admin/AdminTable";
import AdminSearch from "@/src/components/admin/AdminSearch";
import StatusToggle from "@/src/components/admin/StatusToggle";
import { matchesTerm, searchTerm } from "@/src/lib/admin/filter";
import { needsArabic } from "@/src/lib/admin/arabic-gap";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listAdminArticles } from "@/src/services/admin/journal";
import { requireAdmin } from "@/src/lib/admin/auth";

export const dynamic = "force-dynamic";

/** "2026-07-01" → "1 Jul 2026". */
function formatDay(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** English texts with words and no Arabic twin — same rule as the Story pages cards. */
function arabicGaps(row: Record<string, unknown>): number {
  return Object.keys(row).filter((key) => {
    if (!key.endsWith("_ar")) return false;
    const arabic = row[key];
    return needsArabic(row[key.slice(0, -3)]) && !(typeof arabic === "string" && arabic.trim() !== "");
  }).length;
}

export default async function AdminJournalPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";

  const term = searchTerm(query);
  const all = await listAdminArticles();

  const articles = all.filter((article) =>
    matchesTerm(term, [article.title, article.slug, article.category]),
  );

  return (
    <>
      <AdminPageHeader
        title="Journal"
        description="An unpublished article is invisible to visitors — the database policy hides it, so a draft is genuinely private rather than merely unlinked."
        action={
          <AdminLinkButton href={localizePath(activeLocale, "/admin/journal/new")}>
            <Plus size={13} strokeWidth={1.25} />
            New article
          </AdminLinkButton>
        }
      />

      <AdminSearch placeholder="Search by title, slug or category" />

      {articles.length === 0 ? (
        <AdminEmpty
          message={term.length > 0 ? `Nothing matches “${term}”.` : "No articles yet."}
          action={
            term.length > 0 ? undefined : (
              <AdminLinkButton href={localizePath(activeLocale, "/admin/journal/new")}>
                Write the first article
              </AdminLinkButton>
            )
          }
        />
      ) : (
        <AdminTable
          headers={[
            "Title",
            "Category",
            "Date",
            "Read",
            "Languages",
            "Status",
            { label: "Publication action", hidden: true },
            { label: "Edit", hidden: true },
          ]}
        >
          {articles.map((article) => (
            <AdminRow key={article.slug}>
              <AdminCell>
                <span className="block">{article.title}</span>
                {article.isFeatured ? (
                  <span className="mt-1.5 inline-flex h-6 items-center rounded-full border border-gold/40 px-2.5 text-[11px] text-ground-accent">
                    Featured
                  </span>
                ) : null}
              </AdminCell>
              <AdminCell muted>{article.category}</AdminCell>
              <AdminCell muted>
                <span className="whitespace-nowrap">{formatDay(article.publishedAt)}</span>
              </AdminCell>
              <AdminCell muted>
                <span className="whitespace-nowrap">{article.readTimeMinutes} min</span>
              </AdminCell>
              <AdminCell>
                {(() => {
                  const gaps = arabicGaps(article as unknown as Record<string, unknown>);
                  return gaps === 0 ? (
                    <span className="inline-flex h-6 items-center whitespace-nowrap rounded-full border border-success/40 px-2.5 text-[11px] text-success">EN + AR</span>
                  ) : (
                    <span className="inline-flex h-6 items-center whitespace-nowrap rounded-full border border-warning/40 px-2.5 text-[11px] text-warning">Arabic: {gaps} missing</span>
                  );
                })()}
              </AdminCell>
              <AdminCell>
                <AdminStatus
                  live={article.isPublished}
                  liveLabel="Published"
                  offLabel="Draft"
                />
              </AdminCell>
              <AdminCell>
                <StatusToggle
                  kind="article-publish"
                  slug={article.slug}
                  isOn={article.isPublished}
                  onLabel="Unpublish"
                  offLabel="Publish"
                  confirmLabel="Confirm"
                />
              </AdminCell>
              <AdminCell>
                <Link
                  href={localizePath(activeLocale, `/admin/journal/${article.slug}`)}
                  className="inline-flex h-8 items-center rounded-lg border border-ground-border px-3 text-[12px] text-ground no-underline transition-colors duration-300 hover:border-gold/40"
                >
                  Edit
                </Link>
              </AdminCell>
            </AdminRow>
          ))}
        </AdminTable>
      )}
    </>
  );
}
