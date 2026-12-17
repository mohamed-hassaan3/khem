import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { SessionProvider } from "@/src/providers/session-provider";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import "../globals.css";
// import Script from "next/script";

import Footer from "@/src/components/Footer";
import Nav from "@/src/components/Nav";
import StorefrontOnly from "@/src/components/StorefrontOnly";
import CinematicIntro from "@/src/components/intro/CinematicIntro";
import CartDrawer from "@/src/components/ecommerce/CartDrawer";
import AnnouncementBar from "@/src/components/marketing/AnnouncementBar";
import DeferredOverlays from "@/src/components/marketing/DeferredOverlays";
import UmamiAnalytics from "@/src/components/analytics/UmamiAnalytics";
import { getFontVariables } from "@/src/lib/fonts";
// ⚠️ TEMPORARY — delete this import with the pre-launch cover.
import { prelaunchEnabled } from "@/src/lib/prelaunch";
import {
  LOCALES,
  LOCALE_DIRECTION,
  LOCALE_HTML_TAG,
  OG_LOCALE,
  isLocale,
  localeAlternates,
  localizePath,
} from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { getDeliveryTerms } from "@/src/services/delivery";
import { getNavFeatures, getNavigationTree } from "@/src/services/navigation";
// One origin for the whole app. This used to be a second copy of the constant,
// which is how the root layout and every page's canonical could have come to
// disagree about which domain KHEM lives on.
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { getSignupBenefit } from "@/src/services/benefits";
import { getConciergeEmail, getSocialProfiles } from "@/src/services/contact";
import { getGiftSettings } from "@/src/services/settings";
import { jsonLdHtml } from "@/src/lib/json-ld";
import { organizationGraph } from "@/src/lib/structured-data";
import {
  getLiveAnnouncements,
  getMarketingSettings,
} from "@/src/services/marketing";
import { CartDrawerProvider } from "@/src/providers/cart-drawer-provider";
import { CartProvider } from "@/src/providers/cart-provider";
import BagSync from "@/src/components/ecommerce/BagSync";
import { ConsentProvider } from "@/src/providers/consent-provider";
import { CurrencyProvider } from "@/src/providers/currency-provider";
import { DeliveryProvider } from "@/src/providers/delivery-provider";
import { GiftSettingsProvider } from "@/src/providers/gift-settings-provider";
import { I18nProvider } from "@/src/providers/i18n-provider";
import { hasEmbeddingCredentials } from "@/src/lib/search/embed";
import { NavGroundProvider } from "@/src/providers/nav-ground-provider";
import NavigationProgress from "@/src/components/NavigationProgress";
import CardTurnController from "@/src/components/ecommerce/CardTurnController";

/**
 * Both locale trees are prerendered. Without this, the `[locale]` segment would
 * force every route into dynamic rendering.
 */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

const KEYWORDS = {
  en: [
    "KHEM",
    "KHEM Perfumes",
    "Luxury Perfume",
    "Luxury Fragrance",
    "Egyptian Perfume",
    "Niche Perfume",
    "Luxury Egyptian Perfume",
    "Perfume Egypt",
    "Luxury Brand",
    "Luxury Scent",
    "Signature Perfume",
    "Premium Perfume",
    "Exclusive Perfume",
    "Eau de Parfum",
    "extrait de parfum",
    "Unisex Perfume",
    "Arabic Perfume",
    "Luxury Oud",
    "Fine Fragrance",
    "Perfume House",
    "Essence of Heritage",
  ],
  ar: [
    "كيم",
    "عطور كيم",
    "عطور فاخرة",
    "عطر فاخر",
    "عطور مصرية",
    "عطور نيش",
    "عطور مصرية فاخرة",
    "عطور مصر",
    "دار عطور",
    "عطر مميز",
    "أو دو بارفان",
    "إكستريه دو بارفان",
    "عطور للجنسين",
    "عطور عربية",
    "عود فاخر",
    "جوهر التراث",
  ],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  return {
    metadataBase: new URL(SITE_URL),

    applicationName: "KHEM Perfumes",

    title: {
      default:
        locale === "ar"
          ? "عطور كيم KHEM | عطور مصرية فاخرة | جوهر التراث"
          : "KHEM Perfumes | Luxury Egyptian Perfumes | Essence of Heritage",
      template: locale === "ar" ? "%s | عطور كيم" : "%s | KHEM Perfumes",
    },

    description: dict.home.meta.description,

    keywords: KEYWORDS[locale],

    authors: [{ name: "KHEM Perfumes", url: `${SITE_URL}/` }],

    creator: "KHEM Perfumes",

    publisher: "KHEM Perfumes",

    category: "Luxury Perfume",

    alternates: localeAlternates(locale, "/"),

    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-video-preview": -1,
        "max-snippet": -1,
      },
    },

    /*
     * Pinterest domain claim. Renders `<meta name="p:domain_verify" ...>` on
     * every page of both locale trees, which keeps the claim valid however
     * Pinterest re-crawls `khemperfumes.com` — `/` redirects into `/en`, so a
     * tag placed only on one page would be a tag Pinterest can miss.
     */
    verification: {
      other: {
        "p:domain_verify": "6d744990dcb6f69ab9d2afc87047f4a5",
      },
    },

    openGraph: {
      type: "website",
      locale: OG_LOCALE[locale],
      url: `${SITE_URL}${localizePath(locale, "/")}`,
      siteName: "KHEM Perfumes",
      title:
        locale === "ar"
          ? "عطور كيم | جوهر التراث"
          : "KHEM Perfumes | Essence of Heritage",
      description:
        locale === "ar"
          ? "عطور مصرية فاخرة مستوحاة من مصر القديمة. اكتشف مجموعات حصرية صُنعت بأناقة خالدة."
          : "Luxury Egyptian fragrances inspired by Ancient Egypt. Discover exclusive collections crafted with timeless elegance.",

      images: [
        {
          url: "/opengraph-image.png",
          width: 1200,
          height: 630,
          alt: "KHEM Perfumes",
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title:
        locale === "ar"
          ? "عطور كيم | جوهر التراث"
          : "KHEM Perfumes | Essence of Heritage",
      description:
        locale === "ar"
          ? "عطور مصرية فاخرة مستوحاة من التراث ومصنوعة للعالم المعاصر."
          : "Luxury Egyptian fragrances inspired by heritage and crafted for the modern world.",

      images: ["/opengraph-image.png"],
    },

    /*
     * No `icons` or `manifest` block on purpose.
     *
     * Of the six files the previous declaration advertised, only
     * `/favicon.ico` existed. The other five — `/icon.svg`, both PNG
     * favicons, `/apple-touch-icon.png`, `/site.webmanifest` — carry a file
     * extension, so `proxy.ts` lets them through to the App Router, where the
     * `[locale]/[...rest]` catch-all answered each one with a full ~62 KB
     * render of this layout. Four wasted page renders on every page view.
     *
     * Omitting the field lets Next's file-convention metadata emit the icon
     * link from `src/app/favicon.ico` instead; an explicit `metadata.icons`
     * would override that convention, which is why it had to go rather than
     * shrink. Re-add entries here once real assets land in `public/`.
     */

    appleWebApp: {
      capable: true,
      title: "KHEM",
      statusBarStyle: "black-translucent",
    },

    formatDetection: {
      telephone: false,
      email: false,
      address: false,
    },
  };
}

/**
 * `themeColor` belongs to the viewport export, not `metadata` — Next warns on
 * (and ignores) it in `generateMetadata`.
 */
export const viewport: Viewport = {
  themeColor: "#0D0D0D",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  // The segment is untrusted input — it reaches `lang`, `dir`, and the
  // dictionary loader, so narrow it before any of that.
  if (!isLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);

  /*
   * The two marketing surfaces, resolved on the server.
   *
   * Read here rather than inside the components because both are Client
   * Components and neither may hold a Supabase key — and because the *presence*
   * of a bar has to be known before the first paint, so `data-announcement`
   * below can size the header stack in the same HTML the bar arrives in. That is
   * what keeps this feature free of layout shift.
   *
   * All three reads are memoised per request and none of them uses a dynamic
   * API, so this layout stays prerenderable exactly as it was; an admin write
   * revalidates it through `revalidateMarketing()`.
   */
  const [
    marketing,
    announcements,
    signupBenefit,
    navTree,
    deliveryTerms,
    socialProfiles,
    navFeatures,
    conciergeEmail,
    giftSettings,
  ] = await Promise.all([
    getMarketingSettings(locale),
    getLiveAnnouncements(locale),
    getSignupBenefit(),
    /*
     * The menu, which is data now (`supabase/sql/0048_navigation.sql`). Read
     * here rather than inside `<Nav>` because that component is a client one —
     * and read for the Nav's surface specifically, since a row may be offered
     * in the menu without being offered in the Footer's sitemap. The read
     * cannot fail: it falls back to the tree this repository ships.
     */
    getNavigationTree(locale, "nav"),
    /*
     * What delivery costs, for the bag and the checkout alike
     * (`supabase/sql/0053_delivery_terms.sql`). Read here for the same reason
     * the menu is: the four components that price delivery are all client ones,
     * and a total fetched after the first paint is not a flicker, it is a
     * misquote. Cached and revalidated like every other read above, and it
     * cannot fail — it falls back to the terms in `src/lib/cart.ts`.
     */
    getDeliveryTerms("ONLINE"),
    /*
     * The house's real social accounts, for the `Organization` entity below.
     *
     * Read from `"SocialProfile"` rather than written into the structured data
     * as constants, because a `sameAs` claim is an assertion that the house
     * runs that account: if a profile is retired the row goes and the claim
     * goes with it. It also keeps one answer for the Footer's icons and the
     * markup a crawler reads.
     *
     * Cannot fail in a way that matters — an error yields an empty list and
     * `organizationGraph()` omits `sameAs` entirely rather than emitting a
     * broken one.
     */
    getSocialProfiles(),
    // The menus' two picture tiles: the new arrival and the latest article.
    getNavFeatures(locale),
    /*
     * The concierge address `/contact` links to, for the `Organization`'s
     * `contactPoint` (prompts/seo-ai-search.md, D3). Falls back to the house
     * address rather than failing, exactly as the contact page does.
     */
    getConciergeEmail(),
    // The gifting switches (Admin → Settings → Gifting, 0104). Cannot fail:
    // an unreadable row means both on.
    getGiftSettings(),
  ]);

  const showAnnouncements =
    marketing.announcementsEnabled && announcements.length > 0;

  /*
   * ⚠️ TEMPORARY — the pre-launch cover, read once and handed to the two
   * surfaces that advertise the shop.
   *
   * The header and footer are not covered by the cover — a visitor reading
   * `/heritage` while the storefront is closed still sees them — so while the
   * flag is on they must stop offering routes the proxy answers with a redirect
   * back to Coming Soon. Without this, searching a perfume found the perfume,
   * priced it, and then bounced you to the cover when you clicked it.
   *
   * `false` in every normal deployment, and both components render exactly what
   * they render today when it is. See `src/docs/prelaunch.md`.
   */
  const prelaunch = prelaunchEnabled();

  return (
    /*
     * `data-scroll-behavior="smooth"` is required, not decorative.
     *
     * `globals.css` sets `html { scroll-behavior: smooth }`. As of Next 16 the
     * router only neutralises that during a route transition when this
     * attribute is present; without it, the scroll-to-top it performs after a
     * navigation is handed to the CSS smooth-scroll animation, which the
     * incoming page's layout change then cancels. The visible symptom was
     * landing on the 404 page still pinned to the footer after clicking a dead
     * link from the bottom of a long page — the scroll was issued, then lost.
     *
     * Next warns about exactly this in development.
     */
    <html
      lang={LOCALE_HTML_TAG[locale]}
      dir={LOCALE_DIRECTION[locale]}
      data-scroll-behavior="smooth"
      /*
       * Required by the intro's pre-paint script, which stamps `data-intro`
       * on this element *before* React hydrates. React then finds an attribute
       * on `<html>` that its server HTML does not have and reports a hydration
       * mismatch — "some attributes of the server rendered HTML didn't match
       * the client properties", naming `data-intro="off"`, on the second and
       * every subsequent load of a session.
       *
       * This is the price of answering "has this tab already seen the intro?"
       * ahead of the first paint, and it is the same bargain every pre-paint
       * theme script makes. Nothing is being papered over: the attribute is
       * *meant* to differ, because the server cannot know the answer.
       *
       * The prop is deliberately narrow — it suppresses the warning for this
       * element's own attributes and text only, one level deep. It does not
       * apply to `<body>`, to the providers, or to any page below.
       */
      suppressHydrationWarning
    >
      <body
        /*
         * Sizes `--announcement-h` (see `globals.css`), which `<Nav>`'s `top`
         * and the page wrapper below both read. An attribute rather than an
         * inline style so the two breakpoint values live in the stylesheet
         * beside the bar they describe.
         */
        data-announcement={showAnnouncements ? "on" : undefined}
        className={`${getFontVariables(locale)} font-body antialiased`}
      >
        {/*
         * The intro's suppression decision, made before the browser paints.
         *
         * `<CinematicIntro>` ships in the server HTML precisely so that a first
         * visitor never sees a frame of the real site before the curtain. The
         * cost of that is a *returning* visitor would see a frame of the
         * curtain before React could remove it — so the question "has this tab
         * already seen it?" has to be answered by the document itself, ahead of
         * the first paint.
         *
         * Inline and render-blocking rather than `next/script`: every strategy
         * that library offers, `beforeInteractive` included, resolves after the
         * first paint, which is the one thing this cannot do. It is one
         * statement and it interpolates nothing — the string below is a
         * constant, so no request data can reach `dangerouslySetInnerHTML`.
         *
         * First child of `<body>` rather than a hand-written `<head>`, which
         * the App Router owns.
         */}
             {/* <Script id="khem-intro-session-probe" strategy="beforeInteractive">
          {"try{if(sessionStorage.getItem('khem:intro:seen'))document.documentElement.dataset.intro='off'}catch(e){}"}
        </Script> */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              // Home only (`/`, `/ar`): any other first page is shown at once
              // and marks the intro as seen. `off` is set outside the `try`
              // so a throwing sessionStorage cannot put the curtain over a
              // product page.
              "(function(){var d=document.documentElement,p=location.pathname.replace(/\\/+$/,''),h=p===''||p==='/ar'||p==='/en';try{if(!h)sessionStorage.setItem('khem:intro:seen','1');else if(sessionStorage.getItem('khem:intro:seen'))d.dataset.intro='off'}catch(e){}if(!h)d.dataset.intro='off'})()",
          }}
        />

        {/*
         * Who KHEM is, and what this site is — stated once, on every page.
         *
         * Emitted from the root layout rather than from the home page alone so
         * that whichever URL a crawler reaches first carries the brand
         * definition. It is not duplicate content: `@id` is identical on every
         * page, so the statements merge into one entity instead of counting as
         * many.
         *
         * `jsonLdHtml()` and not `JSON.stringify` — see `src/lib/json-ld.ts`
         * for what that difference prevents.
         */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdHtml(
            organizationGraph(socialProfiles, { email: conciergeEmail }),
          )}
        />

        {/*
         * No `<ClerkProvider>` here any more
         * (prompts/clerk-load-only-where-needed.md). It used to wrap every
         * page, so every visitor downloaded Clerk (~350 KB) although most are
         * signed out. Now:
         *
         * - `<SessionProvider>` tells the header, the account menu and the
         *   comment form whether someone is signed in, from Clerk's
         *   `__client_uat` cookie, and loads Clerk (`<ClerkSessionBridge>`) in
         *   the background **only for signed-in visitors**. That keeps their
         *   session token fresh for checkout, discounts, offers and comments.
         * - `/sign-in`, `/sign-up` and `/account` carry the full provider in
         *   their own layouts (`<KhemClerkProvider>`), because they render
         *   Clerk's screens.
         *
         * Server-side `auth()` needs no provider; it reads the request.
         */}
        <SessionProvider locale={locale}>
          {/*
           * The cart wraps the whole tree, not just the page that lists it:
           * the Nav badge, the PDP buy block, and the add-to-bag control on
           * every card in the collection grid all read the same state, and
           * they live on every route.
           *
           * It is a client provider holding `localStorage`-backed state, which
           * does not turn `children` into client components — a Server
           * Component passed through as `children` stays server-rendered.
           */}
          <I18nProvider locale={locale} dictionary={dictionary}>
            {/*
             * Consent wraps the cart rather than nesting inside it: the
             * footer's "Cookie Settings" trigger and the banner itself both
             * need it, and it must outlive any surface that might one day be
             * gated on a stored choice.
             */}
            {/*
             * Visitor analytics (Umami, self-hosted, cookieless). Outside the
             * consent provider on purpose: it sets no cookies, so it counts
             * every visit whatever the banner says, and must not read the
             * stored decision. Renders no markup of its own. See
             * `src/docs/umami-analytics.md`.
             */}
            <UmamiAnalytics />
            <ConsentProvider>
              {/*
               * Currency wraps the shop the way I18n wraps the site: every
               * price, in the catalog and in the bag alike, has to read one
               * value. It renders USD on the server and swaps after hydration
               * — which is what keeps these routes prerendered (see
               * `currency-provider.tsx`).
               */}
              <CurrencyProvider>
                {/*
                 * Delivery sits between currency and the bag: it is priced in
                 * piastres and displayed through `formatPrice`, so it needs the
                 * currency above it, and every surface that quotes it — the
                 * drawer, the cart page, the checkout — is inside the cart.
                 */}
                <DeliveryProvider terms={deliveryTerms}>
                <GiftSettingsProvider settings={giftSettings}>
                <CartProvider>
                  {/* Signed-in bags only, for the bag reminder (0115). */}
                  <BagSync locale={locale} />
                  {/*
                   * Panel visibility, nested inside the cart rather than
                   * merged into it: one is persisted domain state, the other a
                   * boolean about the current viewport. It is a provider and
                   * not `useState` in `<Nav>` because two unrelated subtrees
                   * open the same panel — the header bag and the add-to-bag
                   * control on every product card.
                   */}
                  <CartDrawerProvider>
                    {/*
                     * Wraps `<Nav>` *and* `{children}`, because the declaration
                     * comes from a page and the reader is the header — they have
                     * to share a provider, and the header is not an ancestor of
                     * the page. See `providers/nav-ground-provider.tsx`.
                     */}
                    <NavGroundProvider>
                    {/*
                     * Storefront chrome only: the admin desk has its own shell
                     * and none of the shop's header, footer, drawer or pop-ups
                     * (`StorefrontOnly`, prompts/admin-redesign-stage-6.md).
                     */}
                    <StorefrontOnly>
                    {showAnnouncements ? (
                      <AnnouncementBar
                        announcements={announcements}
                        mode={marketing.announcementMode}
                        intervalMs={marketing.announcementIntervalMs}
                      />
                    ) : null}
                    <Nav
                      tree={navTree}
                      features={navFeatures}
                      prelaunch={prelaunch}
                      /*
                       * A boolean, read on the server: whether the AI Gateway
                       * key is configured. The key itself never leaves the
                       * server; the overlay only learns whether to offer the
                       * descriptive, AI-powered prompts.
                       */
                      semanticSearch={hasEmbeddingCredentials()}
                    />
                    </StorefrontOnly>
                    {/*
                     * The offset for the whole fixed header stack — the
                     * announcement bar *and* the nav bar, not just the bar
                     * above the nav.
                     *
                     * This is what puts every page's first pixel below the
                     * header instead of behind it: banners begin where the nav
                     * ends, and nothing is ever hidden under it. It replaces
                     * the `pt-20` that a dozen pages each carried privately —
                     * one declaration that follows `--nav-h` responsively,
                     * rather than twelve hard-coded copies of one breakpoint's
                     * value.
                     *
                     * `--header-h` collapses to the nav's height alone when no
                     * announcement bar is rendered. See `globals.css`.
                     */}
                    {/*
                     * The page region's cross-fade between pages. Only a
                     * navigation that carries the `khem-page` type animates
                     * (`<LocaleLink>` adds it to links that change page), so a
                     * filter, a `router.refresh()` after a bag change, a
                     * Suspense reveal or the back button swap instantly, as
                     * they always have. The header, footer and drawers sit
                     * outside the named region and never fade; the first load
                     * is not a transition at all, so LCP is untouched.
                     * `.khem-page-fade` in `globals.css`;
                     * prompts/motion-and-first-impression-stage-8.md.
                     */}
                    <ViewTransition
                      name="khem-page"
                      default="none"
                      update={{ "khem-page": "khem-page-fade", default: "none" }}
                    >
                      {/*
                       * The page's one landmark (D4). Account, admin, auth and
                       * unsubscribe render plain wrappers inside it, so no page
                       * nests a second <main>.
                       */}
                      <main id="main" className="pt-[var(--header-h)]">{children}</main>
                    </ViewTransition>
                    <StorefrontOnly>
                    <Footer locale={locale} socials={socialProfiles} prelaunch={prelaunch} />
                    {/*
                     * Mounted once here rather than inside `<Nav>`: it is a
                     * modal dialog over the whole document, and it is opened
                     * from the product grid as well as from the header.
                     */}
                    <CartDrawer />
                    {/*
                     * The page-change indicator at the foot of the screen,
                     * replacing the shared `loading.tsx` screen (owner,
                     * 2026-12-04). Suspense because it reads the search params.
                     */}
                    <Suspense fallback={null}>
                      <NavigationProgress />
                    </Suspense>
                    {/*
                     * The one listener behind every product card's turn
                     * button (card v2) — renders nothing.
                     */}
                    <CardTurnController />
                    {/*
                     * The cookie banner and the offer popup, mounted after the
                     * page is idle (see `DeferredOverlays`). Both are `fixed`,
                     * so neither participates in flow or CLS, and the popup
                     * still waits for the banner to be answered.
                     */}
                    <DeferredOverlays
                      offerPopup={
                        marketing.offerPopupEnabled
                          ? { settings: marketing, benefit: signupBenefit }
                          : null
                      }
                    />
                    </StorefrontOnly>
                    </NavGroundProvider>
                  </CartDrawerProvider>
                </CartProvider>
                </GiftSettingsProvider>
                </DeliveryProvider>
              </CurrencyProvider>
            </ConsentProvider>
          </I18nProvider>
        </SessionProvider>

        {/*
         * The house entrance. Last in the document and outside every provider,
         * because it consumes no context and must be able to cover all of them
         * — including `<CartDrawer>` and the mega-menu.
         *
         * `fixed` and nothing else, so like `<CookieConsent>` above it it never
         * enters the flow and cannot contribute to CLS. It plays on the first
         * document load of a session; client-side navigation cannot replay it,
         * because this layout persists across route changes rather than
         * remounting.
         */}
        <CinematicIntro />
      </body>
    </html>
  );
}
