import { arSA, enUS } from "@clerk/localizations";
import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { preconnect } from "react-dom";

import SessionPublisher from "@/src/components/auth/SessionPublisher";
import { khemClerkAppearance } from "@/src/lib/clerk-appearance";
import { CLERK_LOAD_OPTIONS, clerkFrontendOrigin } from "@/src/lib/clerk-load";
import { localizePath, type Locale } from "@/src/lib/i18n/config";

/**
 * The full Clerk provider, for the routes that render Clerk's own screens:
 * `/sign-in`, `/sign-up` (`<SignIn>`, `<SignUp>`) and `/account`
 * (`<UserProfile>`, sign-out). Everywhere else Clerk is loaded only for
 * signed-in visitors, by `<ClerkSessionBridge>`
 * (prompts/clerk-load-only-where-needed.md).
 *
 * The props are what the root layout used to pass, defined once here. The
 * auth URLs are per-locale: with `as-needed` prefixing an Arabic visitor must
 * be sent to `/ar/sign-in` and returned to `/ar/account`.
 *
 * `dynamic` is deliberately not set (it would make every route under it
 * render per request); the pages that read the session call `auth()`
 * themselves. UI prefetch is left on — these pages need `@clerk/ui`.
 *
 * `<SessionPublisher>` reports the session up to `<SessionProvider>`, so the
 * header above this segment shows the right account state.
 */
export default function KhemClerkProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  /*
   * Start the connection to the Clerk host with the HTML, not after
   * hydration: on a slow link the TLS handshake alone is seconds, and these
   * are the only routes that need it (`src/lib/clerk-load.ts`). Emitted as a
   * `<link rel="preconnect">` in the head by React.
   */
  const clerkOrigin = clerkFrontendOrigin();
  if (clerkOrigin) preconnect(clerkOrigin, { crossOrigin: "anonymous" });

  return (
    <ClerkProvider
      // 45 s for Clerk's scripts instead of 15 — see `src/lib/clerk-load.ts`.
      {...CLERK_LOAD_OPTIONS}
      appearance={khemClerkAppearance}
      /*
       * Always an explicit localization, never `undefined` for English. Clerk
       * re-applies this prop when it changes, but an absent value does not
       * replace strings already loaded — so after switching Arabic → English on
       * the client, the profile sheet stayed Arabic until a full reload.
       */
      localization={locale === "ar" ? arSA : enUS}
      signInUrl={localizePath(locale, "/sign-in")}
      signUpUrl={localizePath(locale, "/sign-up")}
      signInFallbackRedirectUrl={localizePath(locale, "/account")}
      signUpFallbackRedirectUrl={localizePath(locale, "/account")}
    >
      <SessionPublisher />
      {children}
    </ClerkProvider>
  );
}
