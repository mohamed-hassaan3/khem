/**
 * Layout primitives for the customer-facing emails.
 *
 * Distinct from the internal `shell()` in `templates.ts`: that one is a dense
 * label/value notification for the team, this is a brand surface. An
 * acknowledgement is often the first email KHEM ever sends someone.
 *
 * ── Why this looks like 2005 markup ──────────────────────────
 *
 * Email clients are not browsers. Outlook on Windows renders through Word,
 * which supports neither flexbox, nor grid, nor `border-radius`, nor
 * background images, and drops `<style>` blocks entirely. So: nested tables,
 * inline styles on every element, explicit `width` attributes, `<td>`
 * "buttons", and an MSO conditional where Word needs different geometry.
 *
 * ── Dark backgrounds ─────────────────────────────────────────
 *
 * Gmail on Android and Outlook light mode both recolour backgrounds they think
 * are wrong. Every element therefore carries an explicit colour, and the
 * layout stays legible if the obsidian ground is dropped: no text is defined
 * only by its contrast with a background we do not control.
 */

import { HOUSE_EMAIL } from "@/src/constants/contact";
import {
  LOCALE_DIRECTION,
  LOCALE_HTML_TAG,
  localizePath,
  type Locale,
} from "@/src/lib/i18n/config";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import type { SocialProfile } from "@/src/types/contact";
import { SIGNATURE_COPY } from "./copy";
import {
  DISPLAY as DISPLAY_FONT,
  eyebrow as blockEyebrow,
  headline as blockHeadline,
  hero as blockHero,
  masthead as blockMasthead,
  noDetect,
  topline as blockTopline,
} from "./blocks";
import { escapeHtml } from "./escape";

/* ── Tokens ──────────────────────────────────────────────────
 *
 * Mirrors `@theme` in the stylesheet. Restated rather than imported because
 * email cannot use CSS variables — every value must be literal at send time.
 */
const BACKGROUND = "#0d0d0d";
const SURFACE = "#141416";
const GOLD = "#c8a96a";
const CHAMPAGNE = "#e6d6a8";
const IVORY = "#f3efe6";
const MUTED = "#8f8f92";
const BORDER = "#2a2a2d";

const SERIF = "Georgia, 'Times New Roman', 'Cinzel', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/**
 * Absolute base for image URLs.
 *
 * The fallback path only. The mark normally travels as an inline attachment
 * (`src/lib/email/logo.ts`), which renders without the reader having to allow
 * remote images; this is what the signature falls back to when the attachment
 * could not be read. Email cannot resolve relative paths and cannot reach
 * `localhost`, so in that fallback state the mark appears only once the site is
 * deployed. The override exists for staging against a preview deployment.
 */
function assetBase(): string {
  return process.env.EMAIL_ASSET_BASE_URL ?? SITE_URL;
}

/** Hidden preview line — what the inbox shows beside the subject. */
function preheader(text: string): string {
  return `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${BACKGROUND};opacity:0;">${escapeHtml(text)}</div>`;
}

/**
 * Gold-bordered call to action.
 *
 * A `<td>` rather than a `<button>` or a padded `<a>`: Word collapses padding
 * on inline elements, so the cell provides the box and the anchor fills it.
 */
export function ctaButton(label: string, href: string): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
      <tr>
        <td align="center" bgcolor="${BACKGROUND}" style="border:1px solid ${GOLD};padding:15px 38px;">
          <a href="${escapeHtml(href)}" style="font-family:${SERIF};font-size:12px;letter-spacing:0.22em;text-transform:uppercase;color:${GOLD};text-decoration:none;display:inline-block;">${escapeHtml(label)}</a>
        </td>
      </tr>
    </table>`;
}

/**
 * The visitor's own words, quoted back.
 *
 * `body` must arrive already escaped — it is the one place in these templates
 * where untrusted input lands, so the caller passes it through
 * `escapeMultiline` and this function does not second-guess that.
 *
 * The subject value is an LTR island: `ENQUIRY_SUBJECTS` is English-only, and
 * dropping English into an RTL line misplaces the trailing punctuation. Same
 * reasoning as `ltrIsland()` in `src/lib/i18n/rtl.ts`.
 */
export function quoteBlock(
  label: string,
  subjectLabel: string,
  subject: string,
  body: string,
  align: "left" | "right",
): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${BORDER};background-color:${BACKGROUND};">
      <tr>
        <td style="padding:24px 26px;text-align:${align};">
          <p style="margin:0 0 4px 0;font-family:${SANS};font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${GOLD};">${escapeHtml(label)}</p>
          <p style="margin:0 0 14px 0;font-family:${SANS};font-size:12px;color:${MUTED};">${escapeHtml(subjectLabel)}: <span dir="ltr" lang="en">${escapeHtml(subject)}</span></p>
          <p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.85;color:${IVORY};">${body}</p>
        </td>
      </tr>
    </table>`;
}

/**
 * House signature.
 *
 * ```
 *            [ seal ]
 *          KHEM Perfumes
 *        Essence of Heritage
 *
 * Instagram • Facebook • Pinterest • Official House
 *          info@khemperfumes.com
 * ```
 *
 * Four deliberate choices:
 *
 *  - **The mark is normally an inline attachment.** `src` arrives as
 *    `cid:khem-logo` from `src/lib/email/logo.ts`, so it renders on first open
 *    without the reader allowing remote images. `logoSrc` falls back to an
 *    absolute URL when the attachment could not be read, and the parameter
 *    defaults to that URL so the two existing callers in `templates.ts` keep
 *    working unchanged.
 *  - **The name and tagline are live text under the image**, not part of it. A
 *    signature that vanishes entirely when images are blocked is not a
 *    signature; the `alt` carries the mark's meaning in the meantime.
 *  - **`width`/`height` attributes sit alongside the CSS.** Outlook ignores the
 *    style and would otherwise render the 480px source at full size, blowing
 *    the layout apart. The source is square (480×480, circular alpha), so the
 *    box is square too — the earlier 1536×1024 asset was being squashed into
 *    the same square box.
 *  - **The house address is a `mailto:`, below the links.** It is the one line
 *    in the signature somebody acts on, and `HOUSE_EMAIL` is the same constant
 *    that builds the `From:` header, so the address a reader is invited to
 *    write to is the address that actually receives mail.
 */
export function signatureBlock(
  locale: Locale,
  socials: readonly SocialProfile[],
  logoSrc: string = `${assetBase()}/email/khem-logo.png`,
): string {
  const copy = SIGNATURE_COPY[locale];
  const seal = logoSrc;

  const byId = new Map(socials.map((profile) => [profile.id, profile]));

  /*
   * Passed in rather than imported: the profiles are rows in
   * `"SocialProfile"` now, and reading them is async while building an email
   * body is not. The async boundary belongs in the Server Action that sends the
   * message, so it fetches once and hands the list down. A profile that is
   * missing simply drops out of the signature below.
   *
   * Ordered as specified here, not as the query happens to sort.
   */
  const links = [
    { label: "Instagram", url: byId.get("instagram")?.url },
    { label: "Facebook", url: byId.get("facebook")?.url },
    { label: "Pinterest", url: byId.get("pinterest")?.url },
    { label: copy.officialHouse, url: SITE_URL },
  ]
    .filter((link): link is { label: string; url: string } => Boolean(link.url))
    .map(
      (link) =>
        `<a href="${escapeHtml(link.url)}" style="font-family:${SANS};font-size:11px;letter-spacing:0.12em;color:${GOLD};text-decoration:none;">${escapeHtml(link.label)}</a>`,
    )
    .join(
      `<span style="font-family:${SANS};font-size:11px;color:${BORDER};">&nbsp;&nbsp;•&nbsp;&nbsp;</span>`,
    );

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td align="center" style="padding:0 0 22px 0;">
          <div style="height:1px;line-height:1px;font-size:0;background-color:${BORDER};">&nbsp;</div>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 16px 0;">
          <img src="${escapeHtml(seal)}" width="104" height="104" alt="${escapeHtml(copy.logoAlt)}" style="display:block;width:104px;height:104px;border:0;outline:none;text-decoration:none;" />
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 4px 0;">
          <p style="margin:0;font-family:${SERIF};font-size:15px;letter-spacing:0.26em;text-transform:uppercase;color:${IVORY};">${escapeHtml(copy.house)}</p>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 20px 0;">
          <p style="margin:0;font-family:${SERIF};font-size:12px;letter-spacing:0.16em;font-style:italic;color:${GOLD};">${escapeHtml(copy.tagline)}</p>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 12px 0;">${links}</td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 16px 0;">
          <a href="mailto:${escapeHtml(HOUSE_EMAIL)}" dir="ltr" style="font-family:${SANS};font-size:12px;letter-spacing:0.06em;color:${CHAMPAGNE};text-decoration:none;">${escapeHtml(HOUSE_EMAIL)}</a>
        </td>
      </tr>
      <tr>
        <td align="center">
          <p style="margin:0;font-family:${SANS};font-size:10px;letter-spacing:0.08em;line-height:1.8;color:${MUTED};">${escapeHtml(copy.rights)}</p>
        </td>
      </tr>
    </table>`;
}

export interface LuxuryShellInput {
  locale: Locale;
  preheaderText: string;
  eyebrow: string;
  headline: string;
  /** Pre-composed HTML for the middle of the letter. Trusted or pre-escaped. */
  body: string;
  /** House social profiles, for the footer. Read from `"SocialProfile"`. */
  socials: readonly SocialProfile[];
  /**
   * Where the footer's seal comes from — `cid:khem-logo` when the sender
   * attached it, an absolute URL otherwise. Built by `logoSrc()` in
   * `src/lib/email/logo.ts`. Omitted, the footer uses the URL fallback.
   */
  logoSrc?: string;
  /** The small line above the masthead, e.g. "Order KHEM-2027-1024". */
  topline?: string;
  /**
   * The photograph under the masthead (prompts/email-redesign.md, decision 7).
   * Good-news and brand letters only; a letter about money going back, or a
   * question, has none.
   */
  banner?: { src: string; alt: string; caption?: string } | null;
  /**
   * The "check your Junk folder" line. Only on the first letter a person
   * receives (confirmation, welcomes, invitation, enquiry acknowledgement).
   */
  junkNotice?: boolean;
  /** The help line above the footer. On by default; the house slip has its own shell. */
  help?: boolean;
  /**
   * Fine print in the footer, trusted HTML: why this letter came, and the
   * unsubscribe line on marketing letters.
   */
  footerNotes?: readonly string[];
}

/**
 * Colour lock and phone-width rules, for the clients that honour a `<style>`.
 *
 * ── Dark mode ────────────────────────────────────────────────
 *
 * The letter is dark by design. A mail app in dark mode that believes an email
 * does not handle dark mode repaints it with its own palette — the Outlook app
 * turned #141416 into a flat grey. Declaring `light dark` above, and restating
 * every background here inside `prefers-color-scheme: dark`, tells Apple Mail
 * and the Outlook apps the letter already is dark, so they leave it alone.
 * `[data-ogsb]` is the attribute Outlook.com adds to the elements it repaints;
 * the same rules put our colours back there.
 *
 * ── Data detectors ──────────────────────────────────────────
 *
 * iOS and Outlook turn dates and times into blue calendar links. Dates carry
 * invisible joiners (`noDetect()` in blocks.ts); a link the app still makes
 * keeps the surrounding colour.
 */
const LOCKED_BACKGROUNDS = `
    .k-bg { background-color: ${BACKGROUND} !important; }
    .k-card { background-color: ${SURFACE} !important; }
    .k-foot, .k-panel { background-color: #0f0f11 !important; }
    .k-cell { background-color: #101012 !important; }
    .k-paper { background-color: #efe7d6 !important; }
    .k-gold { background-color: ${GOLD} !important; }
`;

const RESPONSIVE_CSS = `
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  @media (prefers-color-scheme: dark) {${LOCKED_BACKGROUNDS}  }
  ${LOCKED_BACKGROUNDS.replace(/\.k-/g, "[data-ogsb] .k-")}
  [data-ogsc] .k-ink { color: #2b241a !important; }
  [data-ogsc] .k-ink-soft { color: #7a6a4c !important; }
  [data-ogsc] .k-ongold { color: ${BACKGROUND} !important; }
  [data-ogsc] .k-gold-text { color: ${GOLD} !important; }
  a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font: inherit !important; }
  @media only screen and (max-width: 480px) {
    .k-pad { padding-left: 22px !important; padding-right: 22px !important; }
    .k-h1 { font-size: 25px !important; }
    .k-col { display: block !important; width: 100% !important; box-sizing: border-box; border-left: 0 !important; border-right: 0 !important; }
    .k-col-2 { border-top: 1px solid #2a2a2d !important; }
    .k-btn { display: block !important; padding: 16px 10px !important; }
    .k-step { font-size: 8px !important; letter-spacing: 0.06em !important; }
  }
`;

/**
 * The full customer-facing document (prompts/email-redesign.md).
 *
 *     [ topline ]                 Order KHEM-2027-1024
 *     [ masthead ]                KHEM · hairline · Essence of Heritage
 *     [ banner ]                  600×330 photograph (optional)
 *     [ letter ]                  eyebrow, headline, body
 *     [ help line ]               address · who answers · when
 *     [ footer ]                  seal, house, socials, links, fine print
 *
 * Cinzel is linked for Apple Mail and iOS, which load it; every other client
 * falls back to Georgia through the font stack in `blocks.ts`.
 */
export function luxuryShell({
  locale,
  preheaderText,
  eyebrow,
  headline,
  body,
  socials,
  logoSrc,
  topline,
  banner,
  junkNotice = false,
  help = true,
  footerNotes = [],
}: LuxuryShellInput): string {
  const dir = LOCALE_DIRECTION[locale];
  const align = dir === "rtl" ? "right" : "left";
  const copy = SIGNATURE_COPY[locale];

  return lockBackgrounds(`<!doctype html>
<html lang="${LOCALE_HTML_TAG[locale]}" dir="${dir}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <meta name="supported-color-schemes" content="light dark" />
    <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
    <title>${escapeHtml(headline)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500&display=swap" rel="stylesheet" />
    <style>${RESPONSIVE_CSS}</style>
  </head>
  <body dir="${dir}" class="k-bg" style="margin:0;padding:0;background-color:${BACKGROUND};-webkit-text-size-adjust:100%;">
    ${preheader(preheaderText)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BACKGROUND}" class="k-bg" style="background-color:${BACKGROUND};">
      <tr>
        <td align="center" style="padding:28px 10px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${SURFACE}" class="k-card" style="width:100%;max-width:600px;background-color:${SURFACE};border:1px solid ${BORDER};">
            ${topline ? blockTopline(topline, align) : ""}
            ${blockMasthead(copy.tagline)}
            ${banner ? blockHero(banner.src, banner.alt, banner.caption) : ""}

            <!-- Letter -->
            <tr>
              <td class="k-pad" style="padding:34px 40px 4px 40px;text-align:${align};">
                ${blockEyebrow(eyebrow, align)}
                ${blockHeadline(headline, align)}
                ${body}
              </td>
            </tr>

            ${help ? helpLine(locale) : ""}
            ${footer(locale, socials, logoSrc, junkNotice, footerNotes)}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`);
}

/**
 * The strong colour lock (prompts/email-redesign.md, Outlook iPhone reports).
 *
 * The Outlook iPhone app's dark mode remaps every background *colour* — and
 * strips `linear-gradient`, so a gradient of the same colour did not survive
 * either. What no mail app's dark mode recolours is a real image. So every
 * inline background colour is also given an 8×8 image of exactly that colour,
 * as a CSS `background-image` and, on cells that carry `bgcolor`, as the old
 * `background` attribute the Outlook apps also honour.
 *
 * The swatches are generated by Cloudinary from an existing house asset
 * (`e_colorize:100` to the exact colour, as PNG) — nothing is uploaded, and the
 * URL is the whole definition. With images blocked, the colour underneath is
 * what shows, exactly as before.
 *
 * Applied once to the finished document, so no block can forget it. Only
 * inline declarations written without a space (`background-color:#141416;`)
 * are touched; the `<style>` rules use `: … !important` and are left alone.
 */
function swatch(hex: string): string {
  return `https://res.cloudinary.com/co1xzkhf/image/upload/w_8,h_8,c_scale,e_colorize:100,co_rgb:${hex.slice(1).toLowerCase()},f_png/hero-onyx_night.webp`;
}

function lockBackgrounds(html: string): string {
  return html
    .replace(
      /background-color:(#[0-9a-fA-F]{6});/g,
      (_m, hex: string) => `background-color:${hex};background-image:url('${swatch(hex)}');background-repeat:repeat;`,
    )
    .replace(
      /bgcolor="(#[0-9a-fA-F]{6})"/g,
      (_m, hex: string) => `bgcolor="${hex}" background="${swatch(hex)}"`,
    );
}

/** "Questions? Write to info@… A person in Cairo replies within 24 hours, Sunday to Thursday." */
function helpLine(locale: Locale): string {
  const copy = SIGNATURE_COPY[locale];
  const mail = `<a href="mailto:${escapeHtml(HOUSE_EMAIL)}" dir="ltr" style="color:${CHAMPAGNE};text-decoration:none;">${escapeHtml(HOUSE_EMAIL)}</a>`;
  return `
            <tr>
              <td class="k-pad" style="padding:0 40px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${BORDER};">
                  <tr>
                    <td align="center" style="padding:20px 0 24px 0;">
                      <p style="margin:0;font-family:${SANS};font-size:12.5px;line-height:1.8;color:${MUTED};">${escapeHtml(copy.helpLead)} ${mail}<br />${noDetect(escapeHtml(copy.helpWho))}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
}

/** Seal, house, tagline, socials, links, fine print, city. */
function footer(
  locale: Locale,
  socials: readonly SocialProfile[],
  logo: string | undefined,
  junkNotice: boolean,
  notes: readonly string[],
): string {
  const copy = SIGNATURE_COPY[locale];
  const seal = logo ?? `${assetBase()}/email/khem-logo.png`;
  const byId = new Map(socials.map((profile) => [profile.id, profile]));

  const link = (text: string, href: string, colour: string) =>
    `<a href="${escapeHtml(href)}" style="font-family:${SANS};font-size:11px;letter-spacing:0.12em;color:${colour};text-decoration:none;">${escapeHtml(text)}</a>`;
  const dot = `<span style="font-family:${SANS};font-size:11px;color:${BORDER};">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>`;

  const social = [
    { label: "Instagram", url: byId.get("instagram")?.url },
    { label: "Facebook", url: byId.get("facebook")?.url },
    { label: "Pinterest", url: byId.get("pinterest")?.url },
    { label: copy.officialHouse, url: SITE_URL },
  ]
    .filter((entry): entry is { label: string; url: string } => Boolean(entry.url))
    .map((entry) => link(entry.label, entry.url, GOLD))
    .join(dot);

  const pages = [
    link(copy.deliveryReturns, `${SITE_URL}${localizePath(locale, "/return-exchange")}`, MUTED),
    link(copy.contact, `${SITE_URL}${localizePath(locale, "/contact")}`, MUTED),
    link(copy.account, `${SITE_URL}${localizePath(locale, "/account")}`, MUTED),
  ].join(dot);

  const fine = (html: string) =>
    `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:10.5px;line-height:1.8;color:#6f6f73;">${html}</p>`;

  return `
            <tr>
              <td align="center" class="k-pad k-foot" bgcolor="#0f0f11" style="background-color:#0f0f11;border-top:1px solid ${BORDER};padding:30px 40px 34px 40px;">
                <img src="${escapeHtml(seal)}" width="64" height="64" alt="${escapeHtml(copy.logoAlt)}" style="display:block;width:64px;height:64px;border:0;margin:0 auto 12px auto;" />
                <p style="margin:0;font-family:${DISPLAY_FONT};font-size:13px;letter-spacing:0.3em;text-indent:0.3em;text-transform:uppercase;color:${IVORY};">${escapeHtml(copy.house)}</p>
                <p style="margin:4px 0 14px 0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:12px;color:${GOLD};">${escapeHtml(copy.tagline)}</p>
                <p style="margin:0 0 8px 0;line-height:1.9;">${social}</p>
                <p style="margin:0 0 16px 0;line-height:1.9;">${pages}</p>
                ${junkNotice ? fine(escapeHtml(copy.junkNotice)) : ""}
                ${notes.map(fine).join("")}
                ${fine(escapeHtml(copy.rights))}
              </td>
            </tr>`;
}

/** A paragraph of trusted, author-written prose. */
export function paragraph(text: string, align: "left" | "right"): string {
  return `<p style="margin:0 0 18px 0;font-family:${SANS};font-size:15px;line-height:1.9;color:${IVORY};text-align:${align};">${escapeHtml(text)}</p>`;
}

/** A muted, smaller paragraph — timing promises, unsubscribe lines. */
export function mutedParagraph(text: string, align: "left" | "right"): string {
  return `<p style="margin:0 0 18px 0;font-family:${SANS};font-size:13px;line-height:1.85;color:${MUTED};text-align:${align};">${escapeHtml(text)}</p>`;
}

/**
 * Gold-marked list.
 *
 * Built from table rows rather than `<ul>`: list markers and their indentation
 * are one of the least consistent things across mail clients, and in RTL they
 * land on the wrong side more often than not.
 */
/**
 * A muted anchor, for the one link that is not a call to action.
 *
 * Underlined and gold rather than a button: leaving a list should be plainly
 * available, not styled to compete with the invitation above it — and not
 * styled to be missed either, which is the failure mode that turns an
 * unsubscribe link into a spam complaint.
 */
export function mutedLink(
  label: string,
  href: string,
  align: "left" | "right",
): string {
  return `<p style="margin:0 0 18px 0;font-family:${SANS};font-size:13px;line-height:1.85;text-align:${align};"><a href="${escapeHtml(href)}" style="color:${GOLD};text-decoration:underline;">${escapeHtml(label)}</a></p>`;
}

export function markedList(items: string[], align: "left" | "right"): string {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td valign="top" style="padding:0 0 12px 0;text-align:${align};">
          <span style="font-family:${SANS};font-size:14px;line-height:1.8;color:${IVORY};"><span style="color:${GOLD};">&#9670;</span>&nbsp;&nbsp;${escapeHtml(item)}</span>
        </td>
      </tr>`,
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">${rows}</table>`;
}

/** Vertical rhythm between blocks. */
export function spacer(height: number): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="height:${height}px;line-height:${height}px;font-size:0;">&nbsp;</td></tr></table>`;
}

/** Sign-off line above the signature. */
export function signoff(text: string, align: "left" | "right"): string {
  return `<p style="margin:0 0 4px 0;font-family:${SERIF};font-size:14px;font-style:italic;color:${MUTED};text-align:${align};">${escapeHtml(text)}</p>`;
}
