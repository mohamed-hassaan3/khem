"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * When the `<LocaleLink>`s inside a subtree prefetch their page.
 *
 * - `viewport` — Next's default: a link prefetches once it nears the viewport.
 * - `intent`   — only when the visitor shows interest: pointer over it, focus
 *                on it, or a finger landing on it.
 *
 * Why this exists (prompts/site-speed.md, A4): Next decides "near the viewport"
 * with a 200px margin and does not look at `transform`, so chrome that is
 * mounted but off-screen — the closed phone menu parked at `-translate-x-full`,
 * the announcement marquee's duplicated track, the cookie card — counted as
 * visible. A first visit to any page fetched ~14 routes' worth of RSC (~157 KB)
 * for links nobody could see, at the moment a phone was still downloading the
 * page's hero.
 *
 * A subtree opts in; nothing else changes. An explicit `prefetch` prop on a
 * link always wins over its scope.
 */
export type LinkPrefetchMode = "viewport" | "intent";

const LinkPrefetchContext = createContext<LinkPrefetchMode>("viewport");

export function LinkPrefetchScope({
  mode,
  children,
}: {
  mode: LinkPrefetchMode;
  children: ReactNode;
}) {
  return <LinkPrefetchContext value={mode}>{children}</LinkPrefetchContext>;
}

export function useLinkPrefetchMode(): LinkPrefetchMode {
  return useContext(LinkPrefetchContext);
}
