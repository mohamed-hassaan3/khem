import type { ReactNode } from "react";

import NavGround from "@/src/components/NavGround";
import type { GroundName } from "@/src/providers/nav-ground-provider";
import EditionOpener from "@/src/components/collections/EditionOpener";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import ProductPrice from "@/src/components/ecommerce/ProductPrice";
import { editionMeta } from "@/src/lib/collections/derive";

import CollectionGrid, {
  type CollectionGridItem,
} from "@/src/components/ecommerce/CollectionGrid";
import ProductCard from "@/src/components/ecommerce/ProductCard";
import { facetVocabulary, productFacets } from "@/src/lib/facets";
import { getCategories } from "@/src/services/products";
import { unitPriceInCents } from "@/src/lib/pricing";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { interpolate } from "@/src/lib/i18n/interpolate";
import type { ProductCardData } from "@/src/types/catalog";
import type { MerchPage } from "@/src/types/catalog";

/**
 * The body shared by `/collections` and `/collections/[slug]` — Server
 * Component.
 *
 * Both routes render the same page: hero, breadcrumb, description, product
 * grid. The only difference is whether a collection is in scope, so the two
 * `page.tsx` files stay thin (params, metadata, data) and the composition lives
 * here.
 *
 * **Only the overview filters.** The chips and the sort control belong to
 * `/collections` alone: a chip row on a single-collection page is a filter whose
 * answer is the page you are already on, and the collection tab bar that used to
 * sit there was a second navigation surface duplicating the menu that is never
 * more than a click away. A collection page is a hero, a description and its
 * goods.
 *
 * Cards are rendered here, on the server, and handed to `<CollectionGrid>` as
 * nodes; only the sort state and the add-to-bag control are client-side.
 */

/**
 * What the hero needs, and no more.
 *
 * A `Collection` row satisfies this structurally, and so does a page assembled
 * in code — which is how `/collections/best-sellers` renders as a collection
 * page without being a `Collection` row it cannot be (see `MERCH_PAGE_FACETS`
 * in `src/lib/facets.ts`). Narrowing the prop is what saved a second page
 * component: nothing here ever read `kind`, `id` or the card crop.
 */
export interface CollectionHeader {
  slug: string;
  name: string;
  description: string;
  bannerUrl: string;
  bannerAlt: string;
}

export interface CollectionViewProps {
  locale: Locale;
  /** `null` renders the whole-catalogue overview. */
  collection: CollectionHeader | null;
  /** Editable presentation for the `/collections` overview. */
  overviewPage?: MerchPage | null;
  products: ProductCardData[];
  /** The opener's eyebrow ("Every creation"). */
  eyebrow?: string;
  /**
   * Replaces the banner opener (`/collections` opens with The Houses —
   * `prompts/collections-bottle-flow.md`). It must print the page's one h1.
   */
  opener?: ReactNode;
  /** The ground the header sits on at the top of the page (default ivory). */
  navGround?: GroundName;
  /** Bands between the opener and the grid (the overview's chapter rail). */
  before?: ReactNode;
  /** Bands after the grid (the overview's chapters, ritual, oils, families). */
  after?: ReactNode;
}

/** Hero fallback for the overview, carried over from the original design. */
const ALL_HERO_IMAGE =
  "https://res.cloudinary.com/co1xzkhf/image/upload/c_fill,g_center,w_1800,h_900/v1797161689/best-sellers-banner-collections-hero.webp";

/**
 * Noir is graded darker than the rest, matching `<CollectionCard tone>` on the
 * home page. Keyed by slug rather than branched inline so a new collection can
 * opt in without touching the JSX.
 */

const CARD_SIZES = "(min-width: 1024px) 33vw, 50vw";

export default async function CollectionView({
  locale,
  collection,
  overviewPage = null,
  products,
  eyebrow,
  before = null,
  after = null,
  opener = null,
  navGround = "ivory",
}: CollectionViewProps) {
  const dict = await getDictionary(locale);

  const heroImage = collection?.bannerUrl ?? overviewPage?.bannerUrl ?? ALL_HERO_IMAGE;
  const heroAlt = collection?.bannerAlt ?? overviewPage?.bannerAlt ?? "";
  const title = collection?.name ?? overviewPage?.name ?? dict.collections.all.name;
  const description =
    collection?.description ??
    overviewPage?.description ??
    dict.collections.all.description;

  const items: CollectionGridItem[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    // What the grid's price sort orders on. The promoted figure, so a bag that
    // says "low to high" agrees with the numbers printed on the cards.
    priceInCents: unitPriceInCents(product),
    inventory: product.inventory,
    facets: productFacets(product),
    card: (
      <ProductCard product={product} locale={locale} sizes={CARD_SIZES} />
    ),
  }));

  /*
   * The chip row and the sort control both belong to the overview alone — see
   * the note at the top of this file. `<CollectionGrid>` drops the chips it
   * cannot fill, so a collection with nothing live in it takes its chip with it.
   */
  const isOverview = collection === null;

  /*
   * The chip row's vocabulary: the two merchandising cuts from the dictionary,
   * and the categories between them from the database — so a category created
   * in the dashboard becomes a chip with no code change, and one switched off
   * stops being offered everywhere at once.
   *
   * Read only for the overview, which is the one screen that prints chips.
   */
  const facets = facetVocabulary(
    isOverview ? await getCategories(locale) : [],
    dict.collections.facets,
  );

  /*
   * The one campaign labelling this page, if there is exactly one.
   *
   * Derived from the products already in hand rather than queried: the page has
   * their promotions attached, so counting them is free, and a line derived from
   * what is actually on screen cannot advertise a campaign whose products are
   * all out of stock and filtered away.
   */
  const labels = new Map<string, number>();

  for (const product of products) {
    const label = product.promotion?.label;
    if (!label) continue;
    labels.set(label, (labels.get(label) ?? 0) + 1);
  }

  const meta = editionMeta(products);
  const campaign =
    labels.size === 1
      ? (() => {
          const [[label, count]] = [...labels];
          return { label, count };
        })()
      : null;

  /*
   * The visitor is shopping, so the page is ivory — banner included. The hero
   * used to keep its own obsidian ground because its photograph was darkened
   * to make ivory type legible; now the photograph runs at its own luminance
   * and the type is charcoal, so the banner belongs to the page.
   */
  return (
    <div className="ground-ivory min-h-screen">
      {/*
        `hero`: the header floats transparently over the banner until the
        visitor scrolls past it.

        This is safe here only because the transparent state takes the *page's*
        ground rather than obsidian — the banner is light and its type is
        charcoal, so the header's links are charcoal too. An earlier version of
        this pass had the header keeping ivory links in that state, which
        painted an invisible header onto a pale limestone photograph.
      */}
      <NavGround ground={navGround} />
      {/*
        The shared edition opener (`prompts/collection-pages-journeys.md`):
        banner, the page's one h1, the description as its lede, and the count
        and "from" price derived from the products.
      */}
      {opener ?? (
      <EditionOpener
        tone="light"
        homeLabel={dict.collections.home}
        eyebrow={eyebrow ?? null}
        title={title}
        lede={description}
        image={{ url: heroImage, alt: heroAlt }}
        meta={[
          ...(meta.fromInCents !== null
            ? [{ label: dict.editions.meta.from, value: <ProductPrice priceInCents={meta.fromInCents} promotion={null} inline className="tabular-nums" /> }]
            : []),
        ]}
      >
        {campaign ? (
          <p
            dir="auto"
            className="mt-3 inline-flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] tracking-[0.08em] text-ground-muted md:mt-6"
          >
            <span className="border border-ground-accent/40 px-2.5 py-1 font-heading text-[9px] uppercase tracking-[0.2em] text-ground-accent">
              {campaign.label}
            </span>
            <span>
              {interpolate(
                campaign.count === 1
                  ? dict.collections.campaignOne
                  : dict.collections.campaign,
                { count: campaign.count },
              )}
            </span>
          </p>
        ) : null}
      </EditionOpener>
      )}

      {before}

      <CollectionGrid
        items={items}
        showFacets={isOverview}
        facetOrder={facets.order}
        facetLabels={facets.labels}
        showSort
        // The opener's lede already carries the description.
        description={null}
      />

      {after}
      <ServicesStrip tone="light" />
    </div>
  );
}
