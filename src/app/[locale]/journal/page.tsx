import type { Metadata } from "next";
import Image from "next/image";

import NavGround from "@/src/components/NavGround";
import Reveal from "@/src/components/animation/Reveal";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import JournalGrid from "@/src/components/journal/JournalGrid";
import { formatArticleDate } from "@/src/lib/format";
import { isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { readingArrow } from "@/src/lib/i18n/rtl";
import {
  getFeaturedArticle,
  getJournalArticles,
  getJournalCategories,
} from "@/src/services/content";

/**
 * ISR, 1 hour — a backstop, not the freshness mechanism.
 *
 * `revalidateArticle()` re-renders this index whenever an article is written,
 * published or withdrawn, so the window only has to catch what that misses.
 *
 * On Vercel it was a day, to keep ISR writes inside the plan. On the VPS a
 * regeneration is one render, and an hour bounds how long an edit made outside
 * the admin (SQL Editor, a migration) can stay unseen. See `prompts/seo-sitemap.md`.
 */
export const revalidate = 3600;

const PATH = "/journal";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = await getDictionary(locale);

  return localeMetadata({
    locale: isLocale(locale) ? locale : "en",
    path: PATH,
    title: dict.journal.meta.title,
    description: dict.journal.meta.description,
    ogTitle: dict.journal.meta.ogTitle,
    ogDescription: dict.journal.meta.ogDescription,
  });
}

export default async function Journal({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [articles, featured, categories] = await Promise.all([
    getJournalArticles(activeLocale),
    getFeaturedArticle(activeLocale),
    getJournalCategories(activeLocale),
  ]);

  const dict = await getDictionary(activeLocale);

  const rest = articles.filter((article) => article.id !== featured?.id);

  return (
    <div className="ground-ivory min-h-screen">
      <NavGround ground="ivory" />
      {/* ── HEADER ─────────────────────────────────── */}
      <section className="px-4 pt-8 sm:px-6 md:px-10 lg:px-12 xl:px-16 md:pt-32">
        <Reveal className="mx-auto max-w-350 pb-8 md:pb-12">
          <p className="eyebrow mb-4">{dict.journal.eyebrow}</p>
          <h1 className="font-heading text-4xl font-normal text-ground sm:text-6xl md:text-7xl">
            {dict.journal.heading}
          </h1>
        </Reveal>
      </section>

      {/* ── FEATURED ARTICLE ────────────────────────── */}
      {featured ? (
        <section className="px-4 pb-6 sm:px-6 md:px-10 lg:px-12 xl:px-16 md:pb-16">
          <Reveal className="mx-auto max-w-350">
            <LocaleLink
              href={`/journal/${featured.slug}`}
              className="card img-zoom group grid grid-cols-1 overflow-hidden no-underline lg:grid-cols-2"
            >
              <div className="relative aspect-4/3 overflow-hidden sm:aspect-auto sm:h-75 lg:h-125">
                <Image
                  src={featured.image.url}
                  alt={featured.image.alt}
                  fill
                  loading="eager"
                  fetchPriority="high"
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="flex flex-col justify-center p-5 sm:p-8 md:p-15">
                {/* Article metadata and copy come from the database — English only. */}
                <div className="mb-5 flex flex-wrap items-center gap-3 md:mb-7 md:gap-4" dir="auto">
                  <span className="eyebrow">{featured.categoryLabel}</span>
                  <span className="h-3 w-px bg-ground-border" aria-hidden="true" />
                  <span className="text-[10px] tracking-widest text-ground-muted/70">
                    {interpolate(dict.common.minRead, {
                      minutes: featured.readTimeMinutes,
                    })}
                  </span>
                  <span className="h-3 w-px bg-ground-border" aria-hidden="true" />
                  <time
                    dateTime={featured.publishedAt}
                    className="text-[10px] tracking-wide text-ground-muted/70"
                  >
                    {formatArticleDate(featured.publishedAt, activeLocale)}
                  </time>
                </div>

                <span className="mb-3 font-heading text-[10px] uppercase tracking-[0.2em] text-ground-accent md:mb-5">
                  <span aria-hidden="true">✦</span> {dict.journal.featured}
                </span>

                <div dir="auto">
                  <h2 className="mb-4 md:mb-6 font-heading text-xl font-normal leading-snug text-ground sm:text-2xl md:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mb-6 line-clamp-3 text-sm leading-loose text-ground-muted md:mb-9 md:line-clamp-none">
                    {featured.excerpt}
                  </p>
                </div>

                <span className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent transition-transform duration-300 ease-out group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                  {dict.journal.readArticle} {readingArrow(activeLocale)}
                </span>
              </div>
            </LocaleLink>
          </Reveal>
        </section>
      ) : null}

      {/* ── CATEGORY FILTER + GRID ──────────────────── */}
      <JournalGrid articles={rest} categories={categories} />
    </div>
  );
}
