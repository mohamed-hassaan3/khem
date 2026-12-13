"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ComponentProps } from "react";

import { usePublicPathname } from "@/src/hooks/use-public-pathname";
import { localizePath, stripLocale } from "@/src/lib/i18n/config";
import { NAVIGATION_START_EVENT } from "@/src/lib/navigation-events";
import { useLocale } from "@/src/providers/i18n-provider";

import { useLinkPrefetchMode } from "./link-prefetch";

type LocaleLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

/** Anything that is not an internal app path is passed through untouched. */
function isExternal(href: string): boolean {
  return !href.startsWith("/") || href.startsWith("//");
}

/**
 * The transition type that lets the page region cross-fade (`<ViewTransition>`
 * around `{children}` in the `[locale]` layout, `.khem-page-fade` in
 * `globals.css`). Only navigations that carry it animate — a filter change, a
 * `router.refresh()` after adding to the bag, the browser's back button or a
 * Suspense reveal carry none, so none of them blink.
 */
const PAGE_TRANSITION = ["khem-page"];

/** The pathname a link leads to, without its query or fragment. */
function pathOf(href: string): string {
  const end = href.search(/[?#]/);
  return end === -1 ? href : href.slice(0, end);
}

/**
 * `next/link` that keeps navigation inside the active locale tree.
 *
 * Internal hrefs are written locale-agnostically (`/heritage`) and prefixed at
 * render time, so no call site has to know which locale it is running under.
 * Under `ar` this yields `/ar/heritage`; under the default `en` the href is
 * unchanged.
 *
 * A link to a *different page* also asks for the page cross-fade. One to the
 * page already on screen (only the query or hash changes — a facet, a sort, an
 * anchor) does not: the content is the same place with different contents, and
 * fading the whole region for it would read as a reload.
 * prompts/motion-and-first-impression-stage-8.md.
 */
export default function LocaleLink({
  href,
  transitionTypes,
  onNavigate,
  prefetch,
  onPointerEnter,
  onFocus,
  onTouchStart,
  ...props
}: LocaleLinkProps) {
  const locale = useLocale();
  const pathname = usePublicPathname();
  const router = useRouter();
  const scopeMode = useLinkPrefetchMode();
  const warmed = useRef(false);
  const external = isExternal(href);
  const resolved = external ? href : localizePath(locale, href);

  const samePage =
    external || stripLocale(pathOf(resolved)).path === stripLocale(pathname).path;

  /*
   * Inside a `LinkPrefetchScope mode="intent"` (and with no explicit
   * `prefetch` here), Next's viewport prefetch is off and the page is warmed
   * the first time the visitor points at, focuses or touches the link — the
   * same request Next would have made, just not for links nobody can see.
   * See `link-prefetch.tsx`.
   */
  const onIntent = prefetch === undefined && scopeMode === "intent";
  const warm = () => {
    if (!onIntent || external || samePage || warmed.current) return;
    warmed.current = true;
    router.prefetch(resolved);
  };

  return (
    <Link
      href={resolved}
      prefetch={onIntent ? false : prefetch}
      transitionTypes={transitionTypes ?? (samePage ? undefined : PAGE_TRANSITION)}
      onNavigate={(event) => {
        onNavigate?.(event);
        // Only a navigation to another page waits on anything worth a loader.
        if (!samePage) window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        warm();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        warm();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        warm();
      }}
      {...props}
    />
  );
}
