/**
 * How Clerk's browser scripts are fetched — tuned for a slow connection.
 * (prompts/admin-newest-search-phone-auth-loading.md, finding D)
 *
 * `<SignIn>`, `<SignUp>` and `<UserProfile>` draw nothing until two scripts
 * have arrived from the Clerk host: `clerk-js` and `@clerk/ui`. Clerk allows
 * each **15 seconds** and then sets its status to `"error"` for good — it
 * does not retry, even if the script lands a moment later. On a weak mobile
 * signal, or a cold start from an email app's in-app browser (no cache, no
 * warm connection — exactly the invitation link), 15 s is not enough, and the
 * card stayed blank or spinning forever.
 *
 * Two changes here, and a third in `<ClerkLoadState>`:
 *
 *   1. `scriptLoadTimeout` raised to 45 s. **Not in Clerk's public types**:
 *      `ClerkProvider` spreads its props into the loader call
 *      (`loadClerkJSScript({ ...this.options, … })` in
 *      `@clerk/react/dist/ClerkProvider-*.mjs`, default `15e3` in
 *      `@clerk/shared/dist/loadClerkJsScript.mjs`), so the prop reaches it —
 *      typed here as a plain object so nothing is cast. If a Clerk upgrade
 *      stops honouring it, the only effect is the old 15 s, and the retry panel
 *      still catches it.
 *   2. The Clerk host, decoded from the publishable key, so the layouts that
 *      render Clerk can `preconnect` to it and the TLS handshake starts with the
 *      HTML instead of after hydration.
 */

/** Spread into every `<ClerkProvider>`: `<ClerkProvider {...CLERK_LOAD_OPTIONS}>`. */
export const CLERK_LOAD_OPTIONS: object = { scriptLoadTimeout: 45_000 };

/**
 * `https://<frontend-api-host>` for this deployment's Clerk instance, or null.
 *
 * Clerk encodes the host in the key (`pk_live_<base64 host>$`); `next.config.ts`
 * decodes it the same way for the CSP. A value that does not decode to a
 * hostname yields null rather than a bad link.
 */
export function clerkFrontendOrigin(): string | null {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const encoded = key.replace(/^pk_(test|live)_/, "");
  if (encoded.length === 0 || encoded === key) return null;

  try {
    const host = atob(encoded).replace(/\$$/, "");
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? `https://${host}` : null;
  } catch {
    return null;
  }
}
