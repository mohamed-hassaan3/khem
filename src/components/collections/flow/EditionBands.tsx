import type { CSSProperties, ReactNode } from "react";

import BagButton from "@/src/components/ecommerce/BagButton";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland } from "@/src/lib/i18n/rtl";

import { displayCaps, numberWord, twoNotes } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import { stoneSwatch, sunStop } from "./palettes";
import Pyramid from "./Pyramid";
import type { FlowBottle } from "./types";

/**
 * The band under each edition's flow (`prompts/collections-bottle-flow.md`):
 * Signature's six scenes, Gemstone's cabinet, Noir's ledger. Server
 * Components; links go to each product's page.
 */

function BandHead({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="kf-band-head">
      <div>
        <p className="kf-eyebrow">{eyebrow}</p>
        <h2 className="kf-band-title">{title}</h2>
      </div>
      <p>{body}</p>
    </div>
  );
}

/** Signature: every bottle's label painting, side by side; notes rise on hover. */
export async function SignatureScenes({
  bottles,
  collectionName,
  locale,
}: {
  bottles: FlowBottle[];
  collectionName: string;
  locale: Locale;
}) {
  const copy = (await getDictionary(locale)).collectionsFlow;
  const island = ltrIsland(locale);
  return (
    <section className="kf kf-scenes-band">
      <div className="kf-wrap">
        <BandHead
          eyebrow={interpolate(copy.signature.scenesEyebrow, { name: collectionName, count: numberWord(copy, bottles.length).toLowerCase() })}
          title={copy.signature.scenesTitle}
          body={copy.signature.scenesBody}
        />
        <div className="kf-scenes" style={{ "--n": bottles.length } as CSSProperties}>
          {bottles.map((bottle) => {
            const stop = sunStop(bottle.slug);
            return (
              <LocaleLink key={bottle.id} href={bottle.href} className="kf-scene" style={{ "--tone": stop.tone } as CSSProperties}>
                {stop.hour ? <span className="kf-hr">{copy.signature.hours[stop.hour]}</span> : null}
                <FlowBottleImage bottle={bottle} sizes="100px" alt="" />
                <b {...island}>{bottle.name}</b>
                {bottle.subtitle ? <small dir="auto">{bottle.subtitle}</small> : null}
                <span className="kf-notes">
                  <Pyramid bottle={bottle} tiers={copy.tiers} />
                </span>
              </LocaleLink>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Gemstone: one card per stone — swatch, origin line, a note from each tier. */
export async function GemCabinet({ bottles, locale }: { bottles: FlowBottle[]; locale: Locale }) {
  const copy = (await getDictionary(locale)).collectionsFlow;
  const island = ltrIsland(locale);
  const count = numberWord(copy, bottles.length);
  return (
    <section className="kf kf-stones-band">
      <div className="kf-wrap">
        <BandHead
          eyebrow={interpolate(copy.gemstone.cabinetEyebrow, { count: count.toLowerCase() })}
          title={interpolate(copy.gemstone.cabinetTitle, { count })}
          body={copy.gemstone.cabinetBody}
        />
        <div className="kf-stones">
          {bottles.map((bottle) => (
            <LocaleLink key={bottle.id} href={bottle.href} className="kf-stone" style={{ "--c": stoneSwatch(bottle.slug, "card") } as CSSProperties}>
              <FlowBottleImage bottle={bottle} sizes="70px" alt="" />
              <div>
                <b>
                  <i />
                  <span {...island}>{bottle.name}</span>
                </b>
                {bottle.subtitle ? <p dir="auto">{bottle.subtitle}</p> : null}
                <small dir="auto">
                  {[bottle.top[0], bottle.heart[0], bottle.base[0]].filter(Boolean).join(" · ")}
                </small>
              </div>
            </LocaleLink>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Noir: the compositions read across — story, the three tiers, price, and a bag button each. */
export async function NoirLedger({ bottles, locale }: { bottles: FlowBottle[]; locale: Locale }) {
  const copy = (await getDictionary(locale)).collectionsFlow;
  const island = ltrIsland(locale);
  const rows: { key: string; label: string; cell: (bottle: FlowBottle) => ReactNode }[] = [
    { key: "story", label: copy.noir.story, cell: (b) => b.subtitle },
    { key: "top", label: copy.tiers.top, cell: (b) => twoNotes(b.top) },
    { key: "heart", label: copy.tiers.heart, cell: (b) => twoNotes(b.heart) },
    { key: "base", label: copy.tiers.base, cell: (b) => twoNotes(b.base) },
    {
      key: "price",
      label: copy.noir.price,
      cell: (b) => <ProductPrice priceInCents={b.priceInCents} promotion={b.promotion} showPercent inline className="tabular-nums" />,
    },
  ];
  const count = numberWord(copy, bottles.length);

  return (
    <section className="kf kf-ledger-band">
      <div className="kf-wrap">
        <BandHead
          eyebrow={copy.noir.ledgerEyebrow}
          title={interpolate(copy.noir.ledgerTitle, { count })}
          body={copy.noir.ledgerBody}
        />
        <div className="kf-ledger-scroll">
          <div className="kf-ledger" role="table" style={{ "--n": bottles.length } as CSSProperties}>
            <div role="row" className="kf-ledger-row">
              <span role="columnheader" />
              {bottles.map((bottle) => (
                <span key={bottle.id} role="columnheader" className="kf-h" {...island}>
                  {displayCaps(bottle.name)}
                </span>
              ))}
            </div>
            {rows.map((row) => (
              <div key={row.key} role="row" className="kf-ledger-row">
                <span role="rowheader" className="kf-k">
                  {row.label}
                </span>
                {bottles.map((bottle) => (
                  <span key={bottle.id} role="cell" dir="auto">
                    {row.cell(bottle)}
                  </span>
                ))}
              </div>
            ))}
            <div role="row" className="kf-ledger-row kf-ledger-actions">
              <span role="cell" />
              {bottles.map((bottle) => (
                <span key={bottle.id} role="cell">
                  <BagButton
                    productId={bottle.id}
                    inventory={bottle.inventory}
                    label={interpolate(copy.addNamed, { name: bottle.name })}
                    className="kf-btn kf-btn-gold"
                  />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
