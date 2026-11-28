import type { Metadata } from "next";
import { notFound } from "next/navigation";

import HomePage from "@/src/components/home/HomePage";
import { getAdminActor } from "@/src/lib/admin/auth";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import {
  HOME_STYLE_LABELS,
  parseHomeStyleSlug,
} from "@/src/lib/landing-sections";
import { getHomeStyle } from "@/src/services/settings";

/**
 * The home page in a chosen style, for an admin only — "Preview ↗" in
 * Content → Home page, step 1 (prompts/home-page-style-switch.md).
 *
 * The real page, with the real content, in a style visitors may not be seeing
 * yet. The same gate as the pre-launch preview: `getAdminActor()` on the
 * server, and the same 404 as an unknown address for anyone else, so the route
 * is never confirmed to exist. No token, no cookie and no query string on `/`.
 *
 * Dynamic because it reads the session; `/` itself never does, and stays
 * statically regenerated.
 */
export const dynamic = "force-dynamic";

/**
 * Titled only for an admin. A static title would be resolved before the gate
 * and printed on the 404 a visitor gets, naming the route it exists to hide.
 */
export async function generateMetadata(): Promise<Metadata> {
  const robots = { index: false, follow: false };
  const admin = await getAdminActor();
  return admin === null ? { robots } : { title: "Home page preview", robots };
}

export default async function HomePreviewPage({
  params,
}: {
  params: Promise<{ locale: string; style: string }>;
}) {
  const admin = await getAdminActor();
  if (admin === null) notFound();

  const { locale, style: slug } = await params;
  const style = parseHomeStyleSlug(slug);
  if (style === null) notFound();

  const activeLocale = isLocale(locale) ? locale : "en";
  const live = await getHomeStyle();

  return (
    <>
      <HomePage locale={activeLocale} style={style} />

      {/*
        The preview's own bar — admin chrome, so English like the rest of the
        Desk. Fixed to the bottom, where it covers nothing the header owns.
      */}
      <div
        dir="ltr"
        lang="en"
        className="fixed inset-x-0 bottom-0 z-60 border-t border-gold/50 bg-ink/95 px-4 py-3 text-ivory backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px]">
          <p className="m-0">
            <span className="font-heading text-[11px] uppercase tracking-[0.2em] text-gold-soft">
              Preview · {HOME_STYLE_LABELS[style]}
            </span>
            <span className="ms-3 text-dim">
              {live === style
                ? "This is the style visitors see now."
                : `Visitors see ${HOME_STYLE_LABELS[live]} until you make this live.`}
            </span>
          </p>
          <a
            href={localizePath("en", "/admin/content/landing")}
            className="inline-flex min-h-10 items-center border border-gold/50 px-4 text-[12px] text-ivory no-underline transition-colors duration-300 hover:border-gold hover:text-gold-soft"
          >
            Back to the Desk
          </a>
        </div>
      </div>
    </>
  );
}
