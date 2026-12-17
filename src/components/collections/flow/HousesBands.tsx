import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ltrIsland } from "@/src/lib/i18n/rtl";

import { countPhrase, roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import { houseStyle } from "./palettes";
import type { FlowBottle, FlowHouse } from "./types";

/**
 * The two bands under The Houses on `/collections` — Server Components with
 * CSS-only motion (`prompts/collections-bottle-flow.md`).
 */

/**
 * The procession: every bottle the house makes, grouped by house, walking in
 * one slow line. The set is drawn twice for a seamless loop; the copy is hidden
 * from assistive tech and the keyboard. Hover or focus stops it.
 */
export async function HousesProcession({ houses, locale }: { houses: FlowHouse[]; locale: Locale }) {
  const copy = (await getDictionary(locale)).collectionsFlow.houses.procession;
  const island = ltrIsland(locale);

  const group = (hidden: boolean) =>
    houses.map((house) => (
      <div key={house.slug} className="kf-belt-group">
        <span className="kf-belt-label">{house.name}</span>
        {house.bottles.map((bottle) => (
          <LocaleLink key={bottle.id} href={bottle.href} tabIndex={hidden ? -1 : undefined}>
            <FlowBottleImage bottle={bottle} sizes="80px" alt="" />
            <span {...island} className="kf-belt-name">
              {bottle.name}
            </span>
            <em>
              <ProductPrice priceInCents={bottle.priceInCents} promotion={bottle.promotion} inline className="tabular-nums" />
            </em>
          </LocaleLink>
        ))}
      </div>
    ));

  return (
    <section className="kf kf-procession">
      <div className="kf-wrap">
        <div className="kf-band-head">
          <div>
            <p className="kf-eyebrow">{copy.eyebrow}</p>
            <h2 className="kf-band-title">{copy.title}</h2>
          </div>
          <p>{copy.body}</p>
        </div>
      </div>
      <div className="kf-belt">
        <div className="kf-belt-track">
          {group(false)}
          <div aria-hidden="true" className="kf-belt-copy">
            {group(true)}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The doors: one arch per house; on hover its neighbouring bottles fan out. */
export async function HousesDoors({ houses, locale }: { houses: FlowHouse[]; locale: Locale }) {
  const copy = (await getDictionary(locale)).collectionsFlow;
  const door = copy.houses.door;

  const pick = (house: FlowHouse): [FlowBottle | null, FlowBottle | null, FlowBottle | null] => {
    const bySlug = (slug: string | null) => (slug ? (house.bottles.find((b) => b.slug === slug) ?? null) : null);
    const chosen = houseStyle(house.slug).door;
    if (chosen) {
      const centre = bySlug(chosen[1]) ?? house.bottles[0] ?? null;
      return [bySlug(chosen[0]), centre, bySlug(chosen[2])];
    }
    return [house.bottles[1] ?? null, house.bottles[0] ?? null, house.bottles[2] ?? null];
  };

  return (
    <section className="kf kf-doors">
      <div className="kf-wrap">
        <ul>
          {houses.map((house, k) => {
            const style = houseStyle(house.slug);
            const [left, centre, right] = pick(house);
            return (
              <li key={house.slug}>
                <LocaleLink href={house.href} className="kf-door">
                  <span
                    className="kf-room"
                    style={{ background: style.room, ...(style.roomFilter ? { filter: style.roomFilter } : null) }}
                  />
                  <span className="kf-trio" aria-hidden="true">
                    {left ? <FlowBottleImage bottle={left} sizes="90px" alt="" /> : <span />}
                    {centre ? <FlowBottleImage bottle={centre} sizes="90px" alt="" /> : <span />}
                    {right ? <FlowBottleImage bottle={right} sizes="90px" alt="" /> : <span />}
                  </span>
                  <span className="kf-shade" />
                  <span className="kf-eyebrow">{interpolate(door.house, { n: roman(k + 1) })}</span>
                  <h3>{house.name}</h3>
                  <p>
                    {countPhrase(copy, house.bottles.length)}
                    {house.priceInCents !== null ? (
                      <>
                        {" · "}
                        {house.uniformPrice ? null : `${door.from} `}
                        <ProductPrice priceInCents={house.priceInCents} promotion={null} inline className="tabular-nums" />
                        {house.uniformPrice ? ` ${door.each}` : null}
                      </>
                    ) : null}
                  </p>
                  <span className="kf-enter">
                    {door.enter} <span className="rtl:hidden">→</span>
                    <span className="hidden rtl:inline">←</span>
                  </span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
