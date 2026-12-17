"use client";

import { useCallback, useMemo, useRef, type CSSProperties } from "react";

import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatVolume } from "@/src/lib/format";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary } from "@/src/providers/i18n-provider";

import { numberWord, roman } from "./copy";
import FlowBottleImage from "./FlowBottleImage";
import FlowControls from "./FlowControls";
import HollowWord from "./HollowWord";
import { houseStyle } from "./palettes";
import type { FlowHouse } from "./types";
import { useAutoFlow } from "./useAutoFlow";

/**
 * The Houses — the opening of `/collections` (`prompts/collections-bottle-flow.md`).
 *
 * The houses take turns on one stage. A house's bottles stand spaced on a
 * dashed arc — each owns an equal slot and is capped to two thirds of it by its
 * own width/height ratio, so neighbours never touch — and slide in from the
 * right in a stagger while the previous house leaves to the left. The ground,
 * the halo and the hollow house name behind change with them. Every value is
 * the approved mockup's.
 */
const SLIDE_MS = 6500;

export default function HousesFlow({ houses, title }: { houses: FlowHouse[]; title: string }) {
  const dict = useDictionary();
  const copy = dict.collectionsFlow;
  const barRefs = useRef<(HTMLElement | null)[]>([]);

  const onProgress = useCallback((active: number, p: number) => {
    barRefs.current.forEach((bar, k) => {
      if (!bar) return;
      bar.style.width = k === active ? `calc(${p * 100}% - ${p * 8}px)` : k < active ? "calc(100% - 8px)" : "0";
    });
  }, []);

  const flow = useAutoFlow({ count: houses.length, ms: SLIDE_MS, onProgress });
  const { index, leaving } = flow;


  const names = useMemo(() => houses.map((house) => house.name), [houses]);
  const total = houses.length;
  const allBottles = houses.reduce((sum, house) => sum + house.bottles.length, 0);

  return (
    <section
      {...flow.rootProps}
      className="kf kf-houses"
      aria-roledescription="carousel"
      aria-label={copy.houses.label}
    >
      <h1 className="sr-only">{title}</h1>

      {houses.map((house, k) => (
        <div
          key={house.slug}
          aria-hidden="true"
          className={`kf-ground${k === index ? " is-on" : ""}`}
          style={{ background: houseStyle(house.slug).ground }}
        />
      ))}

      <HollowWord words={names} active={index} className="kf-houses-word" spacing={0.08} cap={0.5} />

      <div className="kf-wrap">
        <div className="kf-houses-grid">
          <div>
            <div className="kf-houses-copy">
              {houses.map((house, k) => {
                const on = k === index;
                const volume = formatVolume(house.volumeMl);
                return (
                  <article key={house.slug} className={on ? "is-on" : undefined} aria-hidden={!on} inert={!on}>
                    <p className="kf-eyebrow">{interpolate(copy.houses.houseOf, { n: roman(k + 1), total: roman(total) })}</p>
                    <h2 className="sr-only">{house.name}</h2>
                    <p dir="auto" className="kf-lede">
                      {house.description}
                    </p>
                    <div className="kf-facts">
                      <div>
                        <b>{numberWord(copy, house.bottles.length)}</b>
                        <span>{copy.houses.compositions}</span>
                      </div>
                      {house.priceInCents !== null ? (
                        <div>
                          <b>
                            <ProductPrice priceInCents={house.priceInCents} promotion={null} inline className="tabular-nums" />
                          </b>
                          <span>
                            {house.uniformPrice
                              ? volume
                                ? interpolate(copy.houses.eachVolume, { volume })
                                : copy.houses.each
                              : copy.houses.from}
                          </span>
                        </div>
                      ) : null}
                    </div>
                    <LocaleLink href={house.href} className="kf-btn kf-btn-gold">
                      {interpolate(copy.houses.enter, { name: house.name })}
                    </LocaleLink>
                  </article>
                );
              })}
            </div>

            <div className="kf-house-index" role="tablist" aria-label={copy.houses.choose}>
              {houses.map((house, k) => (
                <button
                  key={house.slug}
                  type="button"
                  role="tab"
                  aria-selected={k === index}
                  onClick={() => flow.go(k)}
                >
                  <i
                    className="kf-bar"
                    ref={(node) => {
                      barRefs.current[k] = node;
                    }}
                  />
                  <span className="kf-n">{roman(k + 1)}</span>
                  <span className="kf-l">{house.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="kf-fan-stage">
              {houses.map((house, k) => (
                <Fan
                  key={house.slug}
                  house={house}
                  state={k === index ? "on" : k === leaving ? "gone" : "off"}
                  priority={k === 0}
                />
              ))}
            </div>
            <div className="kf-houses-foot">
              <span className="kf-meta-line">
                {interpolate(copy.houses.summary, { houses: numberWord(copy, total), count: numberWord(copy, allBottles) })}
              </span>
              <FlowControls paused={flow.paused} onPrev={flow.prev} onNext={flow.next} onToggle={flow.togglePause} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * One house's bottles on its arc. Slots cover 90 % of the stage (46 % for two
 * bottles); outer bottles stand lower and smaller (`f = 1 − 0.34t²`), as on
 * Signature's sun path.
 */
function Fan({ house, state, priority }: { house: FlowHouse; state: "on" | "gone" | "off"; priority: boolean }) {
  const style = houseStyle(house.slug);
  const n = house.bottles.length;
  const mid = (n - 1) / 2;
  const span = n <= 2 ? 0.46 : 0.9;
  const slotW = (span * 100) / Math.max(n - 1, 1);
  const at = (t: number) => ({ x: 50 + t * span * 50, y: n <= 2 ? 10 : 8 + 11 * (1 - t * t) });
  const end = at(-1);
  const top = at(0);
  const arc =
    n > 2
      ? `M${end.x - 3} ${100 - end.y + 1.5} Q50 ${2 * (100 - top.y) - (100 - end.y)} ${100 - end.x + 3} ${100 - end.y + 1.5}`
      : `M${at(-1).x - 12} 90 L${at(1).x + 12} 90`;

  return (
    <div
      className={`kf-fan${state === "on" ? " is-on" : state === "gone" ? " is-gone" : ""}`}
      style={{ "--glow": style.glow } as CSSProperties}
      aria-hidden={state !== "on"}
      inert={state !== "on"}
    >
      <span className="kf-halo" />
      <svg className="kf-arc" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={arc} />
      </svg>
      {house.bottles.map((bottle, j) => {
        const t = n === 1 ? 0 : (j - mid) / mid;
        const f = n <= 2 ? 1 : 1 - 0.34 * t * t;
        const pos = at(t);
        const height = `min(${(f * (n <= 2 ? 78 : 70)).toFixed(1)}cqh, ${((f * (0.66 * slotW)) / style.ratio).toFixed(1)}cqw)`;
        return (
          <LocaleLink
            key={bottle.id}
            href={bottle.href}
            className="kf-b"
            title={bottle.name}
            style={
              {
                "--k": j,
                "--h": height,
                "--x": `${pos.x}%`,
                "--y": `${pos.y}%`,
                zIndex: 10 - Math.round(Math.abs(t) * 4),
              } as CSSProperties
            }
          >
            <FlowBottleImage
              bottle={bottle}
              sizes="(min-width: 900px) 160px, 90px"
              priority={priority && Math.abs(t) < 0.5}
            />
          </LocaleLink>
        );
      })}
    </div>
  );
}
