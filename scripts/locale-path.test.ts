/**
 * The public pathname behind a prerendered English page
 * (prompts/locale-switcher-en-path.md).
 *
 * Run: npx tsx --test scripts/locale-path.test.ts
 *
 * `usePathname()` reports `/en/heritage` on a prerendered English page because
 * `src/proxy.ts` rewrites `/heritage` there. Every link built from that path —
 * the language switcher, the sign-in return — was a 404. These pin the mapping
 * back to the visitor's URL, and that `stripLocale` (which the proxy uses on
 * real request URLs) did not change.
 */

import assert from "node:assert/strict";
import test from "node:test";

import { signInPathWithReturn } from "../src/lib/auth-redirect";
import { localizePath, publicPathname, stripLocale } from "../src/lib/i18n/config";

test("the internal English tree maps back to the public URL", () => {
  assert.equal(publicPathname("/en"), "/");
  assert.equal(publicPathname("/en/"), "/");
  assert.equal(publicPathname("/en/heritage"), "/heritage");
  assert.equal(publicPathname("/en/perfume/kyphi"), "/perfume/kyphi");
});

test("public paths are returned unchanged", () => {
  assert.equal(publicPathname("/"), "/");
  assert.equal(publicPathname("/heritage"), "/heritage");
  assert.equal(publicPathname("/ar"), "/ar");
  assert.equal(publicPathname("/ar/heritage"), "/ar/heritage");
  // A segment that merely starts with the locale code is not the locale.
  assert.equal(publicPathname("/engraving"), "/engraving");
  assert.equal(publicPathname("/english-garden"), "/english-garden");
});

test("only one leading /en is removed", () => {
  // `/en/en/x` is what the proxy makes of a public `/en/x` (a 404); mapping it
  // back gives `/en/x`, the URL the visitor actually typed.
  assert.equal(publicPathname("/en/en/heritage"), "/en/heritage");
});

test("never yields an off-site or relative path", () => {
  assert.equal(publicPathname("//evil.example"), "/");
  assert.equal(publicPathname("https://evil.example/x"), "/");
  assert.equal(publicPathname(""), "/");
  assert.equal(publicPathname("heritage"), "/");
});

test("language switcher targets, as the switcher builds them", () => {
  const target = (reported: string, locale: "en" | "ar") =>
    localizePath(locale, stripLocale(publicPathname(reported)).path);

  // The bug: a prerendered /heritage reported /en/heritage → /ar/en/heritage.
  assert.equal(target("/en/heritage", "ar"), "/ar/heritage");
  assert.equal(target("/en/heritage", "en"), "/heritage");
  assert.equal(target("/en", "ar"), "/ar");
  assert.equal(target("/en", "en"), "/");
  assert.equal(target("/ar/heritage", "en"), "/heritage");
  assert.equal(target("/ar", "en"), "/");
  assert.equal(target("/heritage", "ar"), "/ar/heritage");
});

test("sign-in return target uses the public URL", () => {
  assert.equal(
    signInPathWithReturn("en", publicPathname("/en/heritage")),
    "/sign-in?redirect_url=%2Fheritage",
  );
  assert.equal(
    signInPathWithReturn("ar", publicPathname("/ar/heritage")),
    "/ar/sign-in?redirect_url=%2Far%2Fheritage",
  );
});

test("stripLocale is unchanged: /en stays visible to the proxy", () => {
  assert.deepEqual(stripLocale("/en/account"), { locale: "en", path: "/en/account" });
  assert.deepEqual(stripLocale("/ar/account"), { locale: "ar", path: "/account" });
  assert.deepEqual(stripLocale("/account"), { locale: "en", path: "/account" });
});
