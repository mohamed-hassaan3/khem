import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";

import FlowBottleImage from "./FlowBottleImage";
import { twoNotes } from "./copy";
import type { MistBottle, MistPair } from "./types";

/**
 * The accord ledger under Body Care's Threshold (`prompts/mist-openings.md`):
 * one row per accord, its hair mist on the dark half and its body mist on the
 * ivory half, the accord's name sitting on the seam between them. Each side
 * links to that mist's own page. Server Component.
 */
export default function MistLedger({
  pairs,
  copy,
  kinds,
}: {
  pairs: MistPair[];
  copy: { eyebrow: string; title: string; lede: string };
  kinds: { hair: string; body: string };
}) {
  if (pairs.length === 0) return null;

  const cell = (bottle: MistBottle, kind: string, side: "hair" | "body") => (
    <LocaleLink href={bottle.href} className={`km-lcell km-lcell-${side}`} aria-label={`${bottle.name} · ${kind}`}>
      <FlowBottleImage bottle={bottle} sizes="60px" alt="" />
      <span className="km-lmeta">
        <b>{kind}</b>
        <ProductPrice priceInCents={bottle.priceInCents} promotion={bottle.promotion} inline />
      </span>
    </LocaleLink>
  );

  return (
    <section className="kf km-ledger" aria-labelledby="km-ledger-title">
      <div className="kf-wrap">
        <div className="km-ledger-head">
          <div className="km-ledger-title">
            <p className="kf-eyebrow">{copy.eyebrow}</p>
            <h2 id="km-ledger-title">{copy.title}</h2>
          </div>
          <p className="km-ledger-lede">{copy.lede}</p>
        </div>
        <ul className="km-lrows" dir="ltr">
          {pairs.map((pair) => (
            <li key={pair.accord} className="km-lrow">
              {cell(pair.hair, kinds.hair, "hair")}
              <span className="km-lname">
                {pair.name}
                <small dir="auto">{twoNotes(pair.hair.top)}</small>
              </span>
              {cell(pair.body, kinds.body, "body")}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
