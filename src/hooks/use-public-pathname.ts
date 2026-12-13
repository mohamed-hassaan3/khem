"use client";

import { usePathname } from "next/navigation";

import { publicPathname } from "@/src/lib/i18n/config";

/**
 * `usePathname()`, as the visitor's address bar shows it.
 *
 * On a prerendered English page `usePathname()` reports the rewrite target
 * (`/en/heritage`) rather than the URL (`/heritage`); see
 * {@link publicPathname}. The server render and the client compute the same
 * value, so this also avoids the hydration mismatch Next warns about for
 * rewrites. Use this, not `usePathname()`, wherever the path builds a link,
 * matches a route or is compared with `window.location`.
 */
export function usePublicPathname(): string {
  return publicPathname(usePathname() ?? "/");
}
