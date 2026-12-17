"use client";

import { ChevronDown } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  FACET_PARAM,
  parseFacet,
  type ProductFacet,
} from "@/src/lib/facets";
import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * Collection filter + sort control + product grid.
 *
 * Both controls are client-side on purpose: driving them from the server would
 * opt the route out of ISR (AGENTS.md §8 lists the collection pages as
 * static/ISR).
 *
 * The cards themselves are rendered on the *server* and handed over as
 * `ReactNode`s — `<ProductCard>` is an async Server Component, so re-authoring
 * its markup here would fork the card design and drag the catalog projection
 * across the client boundary. This component only filters and reorders the
 * nodes it is given; each card carries its own bag control.
 *
 * ## One filter row, one parameter, and a line that says what it did
 *
 * The overview offers exactly one row of chips, and every chip writes
 * `?facet=`. A facet is either a collection or a merchandising cut that crosses
 * them — `src/lib/facets.ts` explains why those are one vocabulary and not two.
 * This component used to carry a second parameter, `?collection=`, for a second
 * row that never existed on the same screen; the chips it would have needed are
 * these chips, so it is gone. It also used to carry a `tabs` slot for the
 * collection bar on `/collections/[slug]`: a collection page offers no filter
 * and no navigation row at all now, so the slot went with it.
 *
 * WHY THE PARAMETER IS READ FROM `window`, NOT FROM `useSearchParams`:
 * the filter has to be linkable — the Nav and the Footer point at
 * `/collections?facet=best-sellers` — but `useSearchParams` forces the subtree
 * under it to bail out to client rendering, which would strip the entire
 * product grid out of the prerendered HTML that this listing page depends on
 * for SEO. Reading the parameter after mount instead keeps the full catalog in
 * the static HTML and narrows it on hydration. Writes go through
 * `history.replaceState`, which updates the URL without a router round trip for
 * what is purely a client-side view change.
 */

export type SortKey = "featured" | "price-asc" | "price-desc";

/**
 * `SortKey` → the dictionary key its label lives under.
 *
 * The two spellings differ (`price-asc` is a URL-shaped value, `priceAsc` a
 * dictionary key), so the state line and the `<select>` print the same string
 * through this map rather than through a second copy of the copy.
 */
const SORT_LABEL_KEY = {
  featured: "featured",
  "price-asc": "priceAsc",
  "price-desc": "priceDesc",
} as const satisfies Record<SortKey, string>;

export interface CollectionGridItem {
  id: string;
  /** Product name — interpolated into the bag button's accessible label. */
  name: string;
  /** The sort key. Smallest currency unit, per AGENTS.md §9. */
  priceInCents: number;
  /** Every facet this product belongs to — see `productFacets()`. */
  facets: readonly ProductFacet[];
  /**
   * Stock. Caps what the bag control may add — `addLine` clamps against it —
   * and at zero it disables the control rather than letting a card promise
   * something the checkout would refuse.
   */
  inventory: number;
  /** The server-rendered `<ProductCard>`. */
  card: ReactNode;
}

export interface CollectionGridProps {
  items: CollectionGridItem[];
  /**
   * Offer the chip row. The single-collection route is already a filtered view,
   * so it passes `false` — a filter whose answer is the page you are on is not
   * one.
   */
  showFacets?: boolean;
  /**
   * The chip row's vocabulary — printed order, and a label for each value.
   *
   * Passed in rather than imported, because the categories in the middle of the
   * row are rows in the database now and their names are already resolved to the
   * reader's language on the server. It is also the whitelist `parseFacet()`
   * narrows a hand-typed `?facet=` against.
   */
  facetOrder: readonly ProductFacet[];
  /** Translated chip labels, keyed by facet. */
  facetLabels: Readonly<Record<string, string>>;
  /**
   * Offer the sort control. `/collections` is the one screen that lists the
   * whole house, so reordering by price belongs there; a single collection is
   * short enough to read as it was composed, and the control only crowded the
   * bar its description shares.
   */
  showSort?: boolean;
  /**
   * The collection description, server-rendered. It shares a bar with the sort
   * control, and the sort control's state lives here — so the bar is assembled
   * in this component from a slot rather than duplicated in the page.
   */
  /** `null` when the page has already said it (the editions' opener lede). */
  description: ReactNode;
  /**
   * Editorial tiles standing in the grid between the cards — the collection
   * editions' ingredient and stone posters (`prompts/collection-pages-journeys.md`).
   * Each goes after the card at `afterIndex` (0-based). Shown only on the
   * unfiltered, featured-order shelf: a filtered or price-sorted grid is a
   * buying tool and holds products only. A tile after the last visible card is
   * dropped rather than left dangling.
   */
  inserts?: readonly { key: string; afterIndex: number; node: ReactNode }[];
}

/** Cards per "Show more" step. Three rows of four on desktop, six of two on a phone. */
const PAGE_SIZE = 12;

export default function CollectionGrid({
  items,
  showFacets = false,
  facetOrder,
  facetLabels,
  showSort = false,
  description,
  inserts = [],
}: CollectionGridProps) {
  const dict = useDictionary();
  const [sort, setSortState] = useState<SortKey>("featured");
  const [facet, setFacet] = useState<ProductFacet | null>(null);
  /*
   * "Show more", client-side only (Stage 2 D6): the first PAGE_SIZE of the
   * current filter and sort, PAGE_SIZE more per press. Every card is still in
   * the server HTML (the rest carry `hidden`), so crawlers and no-JS visitors
   * keep every product link. A new filter or sort starts again at one page.
   */
  const [limit, setLimit] = useState(PAGE_SIZE);

  /*
   * Back to the top of the shelf after a chip, a sort or Clear. Once the bar is
   * stuck, a new filter would otherwise leave the visitor wherever the old,
   * longer grid had them — mid-results, or past the end of a short one. The
   * sentinel sits just above the bar in normal flow; if it has scrolled above
   * the bar (the bar is stuck), the page returns to it, landing under the
   * header (which reappears on the way up — hence `--header-h`, not
   * `--chrome-h`). Above the shelf nothing moves.
   */
  const shelfTopRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const returnToShelf = () => {
    requestAnimationFrame(() => {
      const sentinel = shelfTopRef.current;
      const toolbar = toolbarRef.current;
      if (!sentinel || !toolbar) return;
      if (sentinel.getBoundingClientRect().top >= toolbar.getBoundingClientRect().top - 1) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      sentinel.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    });
  };

  const setSort = (next: SortKey) => {
    setSortState(next);
    setLimit(PAGE_SIZE);
    returnToShelf();
  };

  /**
   * Only facets with something behind them are offered — the `<MerchGrid>`
   * rule: a chip that filters to nothing is a dead affordance, and an emptied
   * collection should take its chip with it rather than wait for a code change.
   * `facetOrder` supplies the order, so the row reads the same on every visit
   * whatever the catalog happens to hold.
   */
  const available = useMemo(() => {
    if (!showFacets) return [];
    const present = new Set(items.flatMap((item) => item.facets));
    return facetOrder.filter((option) => present.has(option));
  }, [showFacets, items, facetOrder]);

  /*
   * Adopt the parameter on mount, and again whenever the visitor uses the Back
   * button — `history.replaceState` below does not fire `popstate` itself, but
   * arriving here from a Nav link that carried a cut does. An unrecognised value
   * resolves to `null`, so a mistyped URL shows the whole catalog rather than an
   * empty grid.
   */
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      setFacet(parseFacet(params.get(FACET_PARAM), facetOrder));
    };

    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [facetOrder]);

  const selectFacet = (next: ProductFacet | null) => {
    setFacet(next);
    setLimit(PAGE_SIZE);
    returnToShelf();

    const url = new URL(window.location.href);

    if (next === null) {
      url.searchParams.delete(FACET_PARAM);
    } else {
      url.searchParams.set(FACET_PARAM, next);
    }

    window.history.replaceState(null, "", url);
  };

  /**
   * One control for both pieces of state.
   *
   * The line it sits on names the filter and the sort together, so a Clear that
   * dropped only the filter would leave half of what it just described in
   * place.
   */
  const clearAll = () => {
    setSort("featured");
    selectFacet(null);
  };

  const isFiltered = facet !== null;
  const isSorted = sort !== "featured";
  const showInserts = !isFiltered && !isSorted;

  const filtered = useMemo(
    () =>
      items.filter((item) => facet === null || item.facets.includes(facet)),
    [items, facet],
  );

  const sorted = useMemo(() => {
    // A copy: the prop array belongs to the caller.
    const next = [...filtered];

    if (sort === "price-asc") {
      next.sort((a, b) => a.priceInCents - b.priceInCents);
    } else if (sort === "price-desc") {
      next.sort((a, b) => b.priceInCents - a.priceInCents);
    }

    return next;
  }, [filtered, sort]);

  const shown = Math.min(limit, sorted.length);

  return (
    <>
      {/*
        The description, from `md` up. On a phone it is already in the compact
        hero above (two lines), so repeating it here would push the products
        down by the screen the redesign exists to give back.
      */}
{description ? (
            <section className="hidden border-b border-ground-border px-6 py-8 md:block md:px-10 lg:px-12 xl:px-16">
        <div className="mx-auto max-w-350">{description}</div>
      </section>
      ) : null}

      {/*
        One sticky toolbar: chips (when this view offers them), then the result
        count and the sort. It sticks under the header while the grid scrolls.
      */}
      <div ref={shelfTopRef} aria-hidden="true" className="scroll-mt-[var(--header-h)]" />
      <div ref={toolbarRef} className="sticky top-[var(--chrome-h)] z-30 border-b border-ground-border bg-ground-bg transition-[top] duration-500 ease-luxury-bezier motion-reduce:transition-none">
        {available.length > 0 ? (
          <nav aria-label={dict.collections.filterLabel}>
            <div className="khem-scroll-track mx-auto flex max-w-350 items-center gap-2 overflow-x-auto px-4 pt-3 sm:px-6 md:px-10 lg:px-12 xl:px-16">
              <FilterChip
                label={dict.collections.tabAll}
                isActive={facet === null}
                onSelect={() => selectFacet(null)}
              />
              {available.map((option) => (
                <FilterChip
                  key={option}
                  label={facetLabels[option]}
                  isActive={facet === option}
                  onSelect={() => selectFacet(option)}
                />
              ))}
            </div>
          </nav>
        ) : null}

        <div className="mx-auto flex min-h-12 max-w-350 items-center justify-between gap-4 px-4 py-1 text-xs text-ground-muted sm:px-6 md:px-10 lg:px-12 xl:px-16">
          <p aria-live="polite" className={showFacets ? "" : "invisible"}>
            {sorted.length === 1
              ? dict.collections.resultCountOne
              : interpolate(dict.collections.resultCount, {
                  count: sorted.length,
                })}
          </p>
          {showSort ? (
            <div className="relative flex items-center">
              <label htmlFor="collection-sort" className="pe-1 text-ground-muted">
                {dict.collections.sortBy}
              </label>
              <select
                id="collection-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="min-h-11 cursor-pointer appearance-none bg-transparent pe-6 text-xs text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent"
              >
                <option value="featured">
                  {dict.collections.sortOptions.featured}
                </option>
                <option value="price-asc">
                  {dict.collections.sortOptions.priceAsc}
                </option>
                <option value="price-desc">
                  {dict.collections.sortOptions.priceDesc}
                </option>
              </select>
              <ChevronDown
                size={14}
                strokeWidth={1.4}
                aria-hidden="true"
                className="pointer-events-none absolute end-0 top-1/2 -translate-y-1/2 text-ground"
              />
            </div>
          ) : null}
        </div>
      </div>

      <section className="px-4 pb-14 pt-4 sm:px-6 md:px-10 md:pb-28 md:pt-8 lg:px-12 xl:px-16">
        {/* The cards are h3s; this keeps the outline h1 → h2 → h3. */}
        <h2 className="sr-only">{dict.editions.shelf}</h2>
        {/*
          A filter from a shared `?facet=` link, or a sort left set, is never
          applied silently: this line names it and offers to clear it.
        */}
        {showFacets && (isFiltered || isSorted) ? (
          <div className="mx-auto mb-4 flex max-w-350 flex-wrap items-center gap-x-3 gap-y-2 text-[11px] tracking-wide text-ground-muted md:mb-8">
            {isFiltered ? (
              <span>
                {interpolate(dict.collections.activeState.filteredBy, {
                  name: facetLabels[facet],
                })}
              </span>
            ) : null}
            {isFiltered && isSorted ? (
              <span aria-hidden="true" className="text-ground-muted/60">
                ·
              </span>
            ) : null}
            {isSorted ? (
              <span>
                {interpolate(dict.collections.activeState.sortedBy, {
                  name: dict.collections.sortOptions[SORT_LABEL_KEY[sort]],
                })}
              </span>
            ) : null}
            <button
              type="button"
              onClick={clearAll}
              className="min-h-11 cursor-pointer uppercase tracking-[0.2em] text-ground-accent underline-offset-4 transition-colors duration-300 ease-out hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent"
            >
              {dict.collections.activeState.clear}
            </button>
          </div>
        ) : null}

        {sorted.length > 0 ? (
          <>
            <div
              key={`${facet ?? "all"}-${sort}`}
              className="khem-fade mx-auto grid max-w-350 grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-4"
            >
              {sorted.map((item, index) => (
                <Fragment key={item.id}>
                  <div hidden={index >= limit} className="h-full">
                    {/* Cards below the fold arrive a row at a time; the first
                        screen is never hidden (see `<Reveal>`). */}
                    <Reveal delay={revealStagger(index)} className="h-full">
                      {item.card}
                    </Reveal>
                  </div>
                  {showInserts && index < Math.min(limit, sorted.length) - 1
                    ? inserts
                        .filter((insert) => insert.afterIndex === index)
                        .map((insert) => (
                          <div key={insert.key} className="h-full">
                            <Reveal delay={revealStagger(index + 1)} className="h-full">
                              {insert.node}
                            </Reveal>
                          </div>
                        ))
                    : null}
                </Fragment>
              ))}
            </div>

            {sorted.length > PAGE_SIZE ? (
              <div className="mx-auto mt-8 flex max-w-350 flex-col items-center text-center">
                <p className="text-[11px] text-ground-muted">
                  {interpolate(dict.collections.showing, {
                    shown,
                    total: sorted.length,
                  })}
                </p>
                <div
                  aria-hidden="true"
                  className="mt-2.5 h-0.5 w-40 overflow-hidden rounded-full bg-ground-border"
                >
                  <div
                    className="h-full bg-ground-accent transition-[width] duration-500 ease-luxury-bezier motion-reduce:transition-none"
                    style={{ width: `${(shown / sorted.length) * 100}%` }}
                  />
                </div>
                {shown < sorted.length ? (
                  <button
                    type="button"
                    onClick={() => setLimit((current) => current + PAGE_SIZE)}
                    className="btn btn-outline mt-4 h-[46px] rounded-md px-7"
                  >
                    {dict.collections.showMore}
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : (
          <p className="py-10 text-center text-sm text-ground-muted md:py-16">
            {dict.collections.empty}
          </p>
        )}
      </section>
    </>
  );
}

function FilterChip({
  label,
  isActive,
  onSelect,
}: {
  label: string;
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      dir="auto"
      className={`h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 text-xs transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent ${
        isActive
          ? "border-ink bg-ink text-ivory"
          : "border-ground-border text-ground-muted hover:border-ground-accent/50 hover:text-ground"
      }`}
    >
      {label}
    </button>
  );
}
