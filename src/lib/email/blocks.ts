/**
 * The building blocks of every customer letter (prompts/email-redesign.md).
 *
 * One library, so a confirmation and a welcome letter cannot drift into two
 * designs. The visual source is the approved mockup "KHEM House Letters".
 *
 * Same constraints as `layout.ts`, and for the same reasons: nested tables,
 * inline styles on every element, explicit sizes on images, no flexbox, no
 * grid, no background images, no `border-radius`. Every colour is explicit so
 * a client that recolours backgrounds cannot leave text invisible.
 *
 * **Escaping.** A parameter named `…Html` is trusted, pre-composed markup. Every
 * other string is escaped here. Customer input (names, gift text, messages)
 * must only ever arrive through the plain-string parameters.
 *
 * **Direction.** Blocks take `align` ("left" | "right"). The document carries
 * `dir`, so table cells already flow right-to-left in Arabic; numbers, codes
 * and order numbers are wrapped as LTR islands where they appear.
 */

import { escapeHtml } from "./escape";

export type Align = "left" | "right";

/* ── Tokens (mirror `@theme`; literal because email has no CSS variables) ── */

export const T = {
  ground: "#0d0d0d",
  card: "#141416",
  panel: "#0f0f11",
  /** The address/payment cells: one step lighter than a panel, as in the mockup. */
  cell: "#101012",
  cellText: "#e2ded5",
  gold: "#c8a96a",
  champagne: "#e6d6a8",
  ivory: "#f3efe6",
  body: "#e9e5dc",
  soft: "#cfcbc2",
  muted: "#8f8f92",
  line: "#2a2a2d",
  hair: "#1f1f22",
  paper: "#efe7d6",
  ink: "#2b241a",
  seal: "#3a1d1a",
} as const;

/** Display serif: Cinzel where the client loads it (Apple Mail, iOS), Georgia elsewhere. */
export const DISPLAY = "'Cinzel', Georgia, 'Times New Roman', serif";
/** Reading serif for italics (Cinzel has no italic). */
export const SERIF = "Georgia, 'Times New Roman', serif";
export const SANS = "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif";

/**
 * Stop mail apps turning a date or a time into a blue calendar link: a
 * zero-width non-joiner after every space and between digits and letters
 * breaks the pattern they match, and is invisible. `html` must already be
 * escaped.
 */
export function noDetect(html: string): string {
  return html.replace(/ /g, " &zwnj;").replace(/(\d)(?=\d)/g, "$1&zwnj;");
}

/** An LTR island inside a line that may be Arabic. */
export function ltr(text: string): string {
  return `<span dir="ltr" style="unicode-bidi:isolate;">${escapeHtml(text)}</span>`;
}

function opposite(align: Align): Align {
  return align === "right" ? "left" : "right";
}

function tableOpen(style = ""): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${style}">`;
}

/* ── Header pieces ───────────────────────────────────────────── */

/** The thin line above the masthead: the order number, in small caps. */
export function topline(text: string, align: Align): string {
  return `
    <tr>
      <td class="k-pad" style="padding:12px 40px;border-bottom:1px solid ${T.hair};text-align:${align};">
        <p style="margin:0;font-family:${SANS};font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:${T.muted};">${escapeHtml(text)}</p>
      </td>
    </tr>`;
}

/** KHEM, the gold hairline, and the tagline. */
export function masthead(tagline: string): string {
  return `
    <tr>
      <td align="center" class="k-pad" style="padding:34px 40px 26px 40px;">
        <p style="margin:0;font-family:${DISPLAY};font-size:26px;letter-spacing:0.42em;text-indent:0.42em;color:${T.gold};">KHEM</p>
        <table role="presentation" width="48" cellpadding="0" cellspacing="0" border="0" style="margin:16px auto 10px auto;">
          <tr><td style="height:1px;line-height:1px;font-size:0;background-color:${T.gold};">&nbsp;</td></tr>
        </table>
        <p style="margin:0;font-family:${SANS};font-size:10px;letter-spacing:0.34em;text-transform:uppercase;color:${T.muted};">${escapeHtml(tagline)}</p>
      </td>
    </tr>`;
}

/**
 * The photograph under the masthead. 600×330, full width.
 *
 * The cell carries the ground colour, so a client that blocks images shows a
 * dark band with the alt text, never a white hole.
 */
export function hero(src: string, alt: string, caption?: string): string {
  return `
    <tr>
      <td bgcolor="${T.ground}" class="k-bg" style="background-color:${T.ground};font-size:0;line-height:0;">
        <img src="${escapeHtml(src)}" width="600" height="330" alt="${escapeHtml(alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;font-family:${SANS};font-size:12px;line-height:1.5;color:${T.muted};" />
      </td>
    </tr>${
      caption
        ? `
    <tr>
      <td align="center" class="k-pad" style="padding:10px 40px 0 40px;">
        <p style="margin:0;font-family:${SANS};font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:${T.muted};">${escapeHtml(caption)}</p>
      </td>
    </tr>`
        : ""
    }`;
}

/* ── Text ────────────────────────────────────────────────────── */

export function eyebrow(text: string, align: Align): string {
  return `<p style="margin:0 0 12px 0;font-family:${SANS};font-size:10px;letter-spacing:0.3em;text-transform:uppercase;color:${T.gold};text-align:${align};">${escapeHtml(text)}</p>`;
}

export function headline(text: string, align: Align): string {
  return `<h1 class="k-h1" style="margin:0 0 18px 0;font-family:${DISPLAY};font-size:30px;line-height:1.25;font-weight:normal;color:${T.champagne};text-align:${align};">${escapeHtml(text)}</h1>`;
}

/** Body prose. `html` is trusted: author copy, with customer values pre-escaped. */
export function paraHtml(html: string, align: Align): string {
  return `<p style="margin:0 0 16px 0;font-family:${SANS};font-size:15px;line-height:1.85;color:${T.body};text-align:${align};">${html}</p>`;
}

export function para(text: string, align: Align): string {
  return paraHtml(escapeHtml(text), align);
}

export function small(text: string, align: Align): string {
  return `<p style="margin:0 0 16px 0;font-family:${SANS};font-size:13px;line-height:1.8;color:${T.muted};text-align:${align};">${escapeHtml(text)}</p>`;
}

export function gap(height: number): string {
  return `<div style="height:${height}px;line-height:${height}px;font-size:0;">&nbsp;</div>`;
}

/** A section caption over a hairline: "Your selection", "In this parcel". */
export function label(text: string, align: Align): string {
  return `<p style="margin:8px 0 0 0;padding:0 0 10px 0;border-bottom:1px solid ${T.line};font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${T.muted};text-align:${align};">${escapeHtml(text)}</p>`;
}

/* ── Progress ────────────────────────────────────────────────── */

/**
 * Confirmed · Prepared · With courier · Delivered.
 *
 * Seven columns: a step, a rule, a step… The rules are 1px cells, gold where
 * the order has passed, grey ahead. `now` is the step the letter is about;
 * everything before it is done. Diamonds are glyphs so Outlook draws them too.
 */
export function progress(labels: readonly [string, string, string, string], now: 0 | 1 | 2 | 3): string {
  const step = (index: number) => {
    const done = index < now;
    const current = index === now;
    const glyph = done ? "&#9670;" : current ? "&#9672;" : "&#9671;";
    const colour = done || current ? T.gold : T.line;
    const text = done || current ? T.champagne : T.muted;
    return `
        <td width="19%" align="center" valign="top" style="padding:0;">
          <p style="margin:0;font-family:${SANS};font-size:15px;line-height:16px;color:${colour};">${glyph}</p>
          <p class="k-step" style="margin:8px 0 0 0;font-family:${SANS};font-size:9px;line-height:1.4;letter-spacing:0.14em;text-transform:uppercase;color:${text};">${escapeHtml(labels[index] ?? "")}</p>
        </td>`;
  };
  const rule = (index: number) => `
        <td width="8%" valign="top" style="padding:8px 0 0 0;">
          <div style="height:1px;line-height:1px;font-size:0;background-color:${index < now ? T.gold : T.line};">&nbsp;</div>
        </td>`;

  return `
    ${tableOpen(`margin:0 0 30px 0;`)}
      <tr>${step(0)}${rule(0)}${step(1)}${rule(1)}${step(2)}${rule(2)}${step(3)}
      </tr>
    </table>`;
}

/* ── Panels ──────────────────────────────────────────────────── */

/** A framed fact: "Expected delivery — Saturday, 19 December". */
export function callout(key: string, valueHtml: string, subHtml: string | null, align: Align): string {
  return `
    ${tableOpen(`border:1px solid rgba(200,169,106,0.35);background-color:${T.panel};margin:0 0 26px 0;`)}
      <tr>
        <td class="k-panel" bgcolor="${T.panel}" style="padding:20px 24px;text-align:${align};">
          <p style="margin:0 0 4px 0;font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${T.muted};">${escapeHtml(key)}</p>
          <p style="margin:0;font-family:${DISPLAY};font-size:20px;line-height:1.35;color:${T.champagne};">${valueHtml}</p>
          ${subHtml ? `<p style="margin:6px 0 0 0;font-family:${SANS};font-size:13px;line-height:1.7;color:${T.soft};">${subHtml}</p>` : ""}
        </td>
      </tr>
    </table>`;
}

export interface ItemRowInput {
  name: string;
  /** One or two lines of facts, already joined: "Signature · Eau de Parfum · 100 ml". */
  meta: string[];
  /** The right-hand column: a price, "Qty 1", or a link (as `rightHtml`). */
  right?: string;
  rightHtml?: string;
  /** A gold note under the facts: "Gift-wrapped, card for Youssef". */
  note?: string;
  /** Extra trusted markup under the facts (stars, links). */
  extraHtml?: string;
  imageUrl: string | null;
}

/**
 * One bottle: photo, name in display caps, facts, and a right-hand column.
 * A line without a photo keeps its text column aligned with those that have one.
 */
export function itemRow(item: ItemRowInput, align: Align): string {
  const image = item.imageUrl
    ? `<img src="${escapeHtml(item.imageUrl)}" width="64" height="84" alt="" style="display:block;width:64px;height:84px;border:0;background-color:${T.ground};" />`
    : `<div style="width:64px;height:84px;background-color:${T.panel};border:1px solid ${T.line};">&nbsp;</div>`;

  const right = item.rightHtml ?? (item.right ? `<span dir="ltr" style="unicode-bidi:isolate;">${escapeHtml(item.right)}</span>` : "");

  return `
    ${tableOpen(`border-bottom:1px solid ${T.hair};`)}
      <tr>
        <td width="64" valign="middle" style="padding:16px 0;">${image}</td>
        <td width="16" style="font-size:0;">&nbsp;</td>
        <td valign="middle" style="padding:16px 0;text-align:${align};">
          <p dir="ltr" style="margin:0;font-family:${DISPLAY};font-size:15px;letter-spacing:0.12em;text-transform:uppercase;color:${T.ivory};text-align:${align};">${escapeHtml(item.name)}</p>
          ${item.meta.map((line) => `<p style="margin:4px 0 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${T.muted};">${escapeHtml(line)}</p>`).join("")}
          ${item.note ? `<p style="margin:4px 0 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${T.gold};">&#9670;&nbsp;${escapeHtml(item.note)}</p>` : ""}
          ${item.extraHtml ?? ""}
        </td>
        <td valign="middle" nowrap="nowrap" style="padding:16px 0;text-align:${opposite(align)};font-family:${SANS};font-size:14px;color:${T.ivory};">${right}</td>
      </tr>
    </table>`;
}

/** Subtotal, delivery, total. The last row is the emphasised total. */
export function totals(rows: readonly [string, string][], align: Align): string {
  const body = rows
    .map(([key, value], index) => {
      const last = index === rows.length - 1;
      const keyStyle = last
        ? `font-family:${DISPLAY};font-size:17px;color:${T.champagne};`
        : `font-family:${SANS};font-size:13.5px;color:${T.soft};`;
      const valueStyle = last
        ? `font-family:${DISPLAY};font-size:18px;color:${T.champagne};`
        : `font-family:${SANS};font-size:13.5px;color:${T.soft};`;
      const pad = last ? `padding:12px 0 0 0;border-top:1px solid ${T.line};` : "padding:0 0 8px 0;";
      return `
      <tr>
        <td style="${pad}text-align:${align};${keyStyle}">${escapeHtml(key)}</td>
        <td style="${pad}text-align:${opposite(align)};${valueStyle}"><span dir="ltr" style="unicode-bidi:isolate;">${escapeHtml(value)}</span></td>
      </tr>`;
    })
    .join("");

  return `${tableOpen(`margin:14px 0 6px 0;`)}${body}</table>`;
}

/**
 * Two cells side by side (stacked on a phone): address and payment.
 *
 * One frame around both and a single divider between them, rather than a
 * border on each cell: with collapsed cell borders some clients (Outlook,
 * Gmail's app) drop a cell's bottom edge, which left the frame open on one
 * side. The divider sits on the second cell's leading edge — left in English,
 * right in Arabic — and becomes a top rule when the cells stack.
 */
export function twoCols(cells: readonly { key: string; valueHtml: string }[], align: Align): string {
  const divider = align === "right" ? "border-right" : "border-left";
  const cell = (c: { key: string; valueHtml: string }, index: number) => `
        <td class="${index === 0 ? "k-col k-cell" : "k-col k-col-2 k-cell"}" width="50%" valign="top" bgcolor="${T.cell}" style="padding:18px 20px;background-color:${T.cell};${index === 0 ? "" : `${divider}:1px solid ${T.line};`}text-align:${align};">
          <p style="margin:0 0 8px 0;font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${T.gold};">${escapeHtml(c.key)}</p>
          <p style="margin:0;font-family:${SANS};font-size:13.5px;line-height:1.75;color:${T.cellText};">${c.valueHtml}</p>
        </td>`;

  return `
    ${tableOpen(`margin:26px 0;border:1px solid ${T.line};`)}
      <tr>${cells.map(cell).join("")}
      </tr>
    </table>`;
}

/** The wax seal on the gift card — the mockup's seal, rendered once to a 4× PNG. */
const WAX_SEAL = "https://res.cloudinary.com/co1xzkhf/image/upload/khem/email/wax-seal.png";

/**
 * The gift card, shown back as it will be written: paper colour, the wax seal
 * in the corner, the text in italic — exactly as the mockup draws it (26 × 28
 * padding, the seal 18px from the top and 22px from the edge). `messageHtml`
 * is the customer's text, escaped by the caller with line breaks as `<br />`.
 *
 * The seal is an image because email cannot draw the mockup's radial gradient
 * and inset ring; with images blocked the card simply has no seal.
 */
export function giftCard(to: string, messageHtml: string, align: Align): string {
  const edge = opposite(align);
  return `
    ${tableOpen(`margin:20px 0 6px 0;`)}
      <tr>
        <td dir="auto" class="k-paper" bgcolor="${T.paper}" style="padding:18px 22px 26px 28px;${align === "right" ? "padding:18px 28px 26px 22px;" : ""}background-color:${T.paper};text-align:${align};">
          ${tableOpen()}
            <tr>
              <td valign="top" style="padding:8px 0 0 0;text-align:${align};">
                <p class="k-ink-soft" style="margin:0 0 10px 0;font-family:${SANS};font-size:9.5px;letter-spacing:0.26em;text-transform:uppercase;color:#7a6a4c;">${escapeHtml(to)}</p>
                <p class="k-ink" style="margin:0;max-width:40ch;font-family:${SERIF};font-style:italic;font-size:17px;line-height:1.6;color:${T.ink};">${messageHtml}</p>
              </td>
              <td width="30" valign="top" style="padding:0;padding-${align === "right" ? "right" : "left"}:16px;text-align:${edge};">
                <img src="${WAX_SEAL}" width="30" height="30" alt="" style="display:block;width:30px;height:30px;border:0;" />
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
}

/**
 * Three short promises between hairlines. Stacked on a phone.
 * Dividers on each later cell's leading edge — left in English, right in Arabic.
 */
export function promises(items: readonly [string, string, string], align: Align): string {
  const divider = align === "right" ? "border-right" : "border-left";
  const cell = (text: string, first: boolean) => `
        <td class="${first ? "k-col" : "k-col k-col-2"}" width="33%" align="center" valign="top" style="padding:16px 10px;${first ? "" : `${divider}:1px solid ${T.line};`}">
          <p style="margin:0 0 4px 0;font-family:${SANS};font-size:9px;color:${T.gold};">&#9670;</p>
          <p style="margin:0;font-family:${SANS};font-size:11.5px;line-height:1.55;color:${T.soft};">${escapeHtml(text)}</p>
        </td>`;
  return `
    ${tableOpen(`border-top:1px solid ${T.line};border-bottom:1px solid ${T.line};margin:6px 0 28px 0;`)}
      <tr>${cell(items[0], true)}${cell(items[1], false)}${cell(items[2], false)}
      </tr>
    </table>`;
}

/** Gold-diamond list. Each item may lead with a bold phrase. */
export function list(items: readonly { lead?: string; text: string }[], align: Align): string {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td width="18" valign="top" style="padding:0 0 12px 0;font-family:${SANS};font-size:9px;line-height:26px;color:${T.gold};">&#9670;</td>
        <td valign="top" style="padding:0 0 12px 0;font-family:${SANS};font-size:14.5px;line-height:1.75;color:${T.body};text-align:${align};">${
          item.lead ? `<strong style="color:${T.champagne};font-weight:600;">${escapeHtml(item.lead)}</strong> ` : ""
        }${escapeHtml(item.text)}</td>
      </tr>`,
    )
    .join("");
  return `${tableOpen(`margin:14px 0 22px 0;`)}${rows}</table>`;
}

/** A centred line between hairlines. */
export function quote(text: string, by: string | null): string {
  return `
    ${tableOpen(`border-top:1px solid ${T.line};border-bottom:1px solid ${T.line};margin:6px 0 26px 0;`)}
      <tr>
        <td align="center" style="padding:22px 0;">
          <p style="margin:0;font-family:${SERIF};font-style:italic;font-size:18px;line-height:1.6;color:${T.champagne};">${escapeHtml(text)}</p>
          ${by ? `<p style="margin:10px 0 0 0;font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${T.muted};">${escapeHtml(by)}</p>` : ""}
        </td>
      </tr>
    </table>`;
}

/**
 * Somebody's own words, framed: an enquiry quoted back, a note from the Desk.
 * `bodyHtml` arrives escaped (and with `<br />`) from the caller.
 */
export function framedNote(key: string, sub: string | null, bodyHtml: string, align: Align): string {
  return `
    ${tableOpen(`border:1px solid ${T.line};background-color:${T.panel};margin:4px 0 26px 0;`)}
      <tr>
        <td dir="auto" class="k-panel" bgcolor="${T.panel}" style="padding:20px 24px;text-align:${align};">
          <p style="margin:0 0 4px 0;font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${T.gold};">${escapeHtml(key)}</p>
          ${sub ? `<p style="margin:0 0 12px 0;font-family:${SANS};font-size:12px;color:${T.muted};">${sub}</p>` : ""}
          <p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.8;color:${T.body};">${bodyHtml}</p>
        </td>
      </tr>
    </table>`;
}

/**
 * A code, framed twice: label, the code in display caps, what it is worth,
 * and its terms. Shared by every letter that carries a code.
 */
export function codeBlock(key: string, code: string, worth: string | null, terms: string | null): string {
  return `
    ${tableOpen(`margin:12px 0 30px 0;`)}
      <tr>
        <td style="padding:5px;border:1px solid rgba(200,169,106,0.18);">
          ${tableOpen(`border:1px solid rgba(200,169,106,0.45);`)}
            <tr>
              <td align="center" style="padding:24px;">
                <p style="margin:0 0 6px 0;font-family:${SANS};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:${T.muted};">${escapeHtml(key)}</p>
                <p dir="ltr" style="margin:0 0 6px 0;font-family:${DISPLAY};font-size:26px;letter-spacing:0.28em;text-indent:0.28em;color:${T.gold};">${escapeHtml(code)}</p>
                ${worth ? `<p style="margin:0 0 4px 0;font-family:${DISPLAY};font-size:16px;color:${T.champagne};">${escapeHtml(worth)}</p>` : ""}
                ${terms ? `<p style="margin:0;font-family:${SANS};font-size:12px;line-height:1.7;color:${T.muted};">${escapeHtml(terms)}</p>` : ""}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
}

/**
 * The call to action. `solid` is the one primary button of a letter (gold
 * fill); the rest are outlined. `altHtml` is a quiet line under it.
 */
export function cta(text: string, href: string, solid: boolean, altHtml?: string): string {
  const fill = solid ? T.gold : T.ground;
  const colour = solid ? T.ground : T.gold;
  return `
    ${tableOpen(`margin:10px 0 26px 0;`)}
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
            <tr>
              <td class="k-btn ${solid ? "k-gold" : "k-bg"}" align="center" bgcolor="${fill}" style="background-color:${fill};border:1px solid ${T.gold};padding:15px 38px;">
                <a href="${escapeHtml(href)}" class="${solid ? "k-ongold" : "k-gold-text"}" style="font-family:${DISPLAY};font-size:12px;letter-spacing:0.22em;text-transform:uppercase;color:${colour};text-decoration:none;display:inline-block;">${escapeHtml(text)}</a>
              </td>
            </tr>
          </table>
          ${altHtml ? `<p style="margin:14px 0 0 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${T.muted};">${altHtml}</p>` : ""}
        </td>
      </tr>
    </table>`;
}

/** A gold inline link for the quiet lines under a button. */
export function inlineLink(text: string, href: string): string {
  return `<a href="${escapeHtml(href)}" style="color:${T.gold};text-decoration:underline;">${escapeHtml(text)}</a>`;
}

/** "With warm regards," / "The House of KHEM, Cairo". */
export function signoff(closing: string, house: string, align: Align): string {
  return `
    <p style="margin:4px 0 0 0;font-family:${SERIF};font-style:italic;font-size:14px;color:${T.muted};text-align:${align};">${escapeHtml(closing)}</p>
    <p style="margin:6px 0 30px 0;font-family:${DISPLAY};font-size:13px;letter-spacing:0.14em;text-transform:uppercase;color:${T.champagne};text-align:${align};">${escapeHtml(house)}</p>`;
}

/** Two bottles side by side (stacked on a phone): "Where to begin". */
export function picks(
  items: readonly { name: string; text: string; href: string; imageUrl: string; link: string }[],
  align: Align,
): string {
  const cell = (item: (typeof items)[number], first: boolean) => `
        <td class="k-col" width="50%" valign="top" style="padding:0;${first ? `padding-${align === "right" ? "left" : "right"}:8px;` : `padding-${align === "right" ? "right" : "left"}:8px;`}text-align:${align};">
          <a href="${escapeHtml(item.href)}" style="text-decoration:none;"><img src="${escapeHtml(item.imageUrl)}" width="268" height="308" alt="${escapeHtml(item.name)}" style="display:block;width:100%;max-width:268px;height:auto;border:0;background-color:${T.ground};" /></a>
          <p dir="ltr" style="margin:12px 0 2px 0;font-family:${DISPLAY};font-size:14px;letter-spacing:0.14em;text-transform:uppercase;color:${T.ivory};text-align:${align};">${escapeHtml(item.name)}</p>
          <p style="margin:0 0 8px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${T.muted};">${escapeHtml(item.text)}</p>
          <a href="${escapeHtml(item.href)}" style="font-family:${SANS};font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:${T.gold};text-decoration:none;border-bottom:1px solid ${T.gold};">${escapeHtml(item.link)}</a>
          <div style="height:16px;line-height:16px;font-size:0;">&nbsp;</div>
        </td>`;
  return `
    ${tableOpen(`margin:14px 0 22px 0;`)}
      <tr>${items.map((item, index) => cell(item, index === 0)).join("")}
      </tr>
    </table>`;
}
