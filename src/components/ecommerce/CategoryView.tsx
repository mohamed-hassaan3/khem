import BodyEdition from "@/src/components/collections/BodyEdition";
import ServicesStrip from "@/src/components/collections/ServicesStrip";
import Reveal from "@/src/components/animation/Reveal";
import { revealStagger } from "@/src/components/animation/stagger";
import DiscoveryComparison from "@/src/components/ecommerce/DiscoveryComparison";
import { GUTTER } from "@/src/components/collections/tone";
import GiftFeature from "@/src/components/sets/GiftFeature";
import PromiseThread from "@/src/components/sets/PromiseThread";
import SetCard from "@/src/components/sets/SetCard";
import SetsClosing from "@/src/components/sets/SetsClosing";
import SetsHero from "@/src/components/sets/SetsHero";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { getBenefitSettings } from "@/src/services/benefits";
import type { Collection, ProductCardData } from "@/src/types/catalog";

/**
 * The non-fragrance half of `/collections/[slug]` — Server Component.
 *
 * Body care, home fragrance, discovery sets and gift sets each used to hold a
 * route of their own (`/body-care`, `/room-fragrance`, `/discovery`,
 * `/gift-set`). They are collections like any other, so they now live under
 * `/collections/[slug]` with the rest and those paths permanently redirect —
 * one URL per set of goods rather than two.
 *
 * What they are *not* is chapters of the perfume library, and that is why this
 * component exists beside `<CollectionView>` rather than inside it. A fragrance
 * collection is a grid of cards that lead to a detail page; these four sell from
 * the card itself and open on an editorial hero, so the page shapes genuinely
 * differ. Each section below is the component the old route already used, moved
 * rather than rewritten.
 *
 * The kind is what selects both the layout and the copy, so a collection whose
 * `kind` is set in the admin dashboard gets the right page with no edit here.
 */

/**
 * What this view needs of the row it is given.
 *
 * Structural rather than `Collection`, because since `0045_category.sql` the
 * same four layouts serve two kinds of row: a **category** page
 * (`/collections/body-care`) and the **collections** standing under it
 * (`/collections/body-mist`). Both carry a name, a description, a banner and a
 * kind, and nothing here needs more than that — so both are accepted without
 * either being cast to the other.
 */
export type CategoryViewRow = Pick<
  Collection,
  "slug" | "name" | "description" | "bannerUrl" | "bannerAlt" | "kind"
>;

export interface CategoryViewProps {
  locale: Locale;
  /** Never `FRAGRANCE` — that branch renders `<CollectionView>`. */
  collection: CategoryViewRow;
  products: ProductCardData[];
}

export default async function CategoryView({
  locale,
  collection,
  products,
}: CategoryViewProps) {
  const dict = await getDictionary(locale);

  /*
   * Whether the Discovery Credit is running.
   *
   * Read here rather than inside the DISCOVERY branch because a `switch` arm is
   * not a place to `await`, and read for every kind because one extra
   * request-memoised row is cheaper than a second component. When it is off,
   * **every** sentence promising the credit disappears from this page — the
   * banner note, the "Unlock Your Credit" step, and the comparison row — and the
   * layout closes over them rather than leaving a gap.
   */
  const { discoveryCreditEnabled } = await getBenefitSettings();

  switch (collection.kind) {
    /* Rituals for the skin. */
    case "BODY":
      return <BodyEdition locale={locale} collection={collection} products={products} />;

    /*
     * The way in — rebuilt in `prompts/quick-access-pages-redesign.md`: an
     * obsidian opening over the stored banner, the sets as large cards whose
     * contents collapse to three, the promise on a gold thread, the comparison
     * table, and gift sets offered at the close.
     */
    case "DISCOVERY": {
      const copy = dict.discovery;
      const qa = dict.quickAccess;
      const steps = copy.promise.steps;

      return (
        <div className="ground-ivory min-h-screen bg-ground-bg">
          <SetsHero
            align="center"
            homeLabel={dict.collections.home}
            eyebrow={copy.eyebrow}
            titleLead={copy.titleLead}
            titleAccent={copy.titleAccent}
            description={copy.description}
            note={discoveryCreditEnabled ? copy.note : null}
            image={{ url: collection.bannerUrl, alt: collection.bannerAlt }}
            primary={{ href: "#sets", label: qa.discovery.cta }}
          />

          <SetShelf
            id="sets"
            eyebrow={qa.discovery.listEyebrow}
            heading={qa.discovery.listHeading}
            sets={products}
            locale={locale}
            unit="vials"
            showCredit={discoveryCreditEnabled}
            emptyLabel={copy.empty}
          />

          {/*
            Three steps become two when the credit is off: "Unlock Your Credit"
            describes a benefit the house has withdrawn, so it is dropped rather
            than reworded, and the thread lays out the two that remain.
          */}
          <PromiseThread
            eyebrow={copy.promise.eyebrow}
            heading={copy.promise.heading}
            steps={[steps.choose, steps.discover, ...(discoveryCreditEnabled ? [steps.unlock] : [])]}
          />

          <DiscoveryComparison sets={products} locale={locale} showCreditRow={discoveryCreditEnabled} />

          <SetsClosing
            copy={qa.discovery.closing}
            href="/collections/gift-set"
            imageAlt={qa.discovery.closingImageAlt}
          />
          {/* The house services close every collection page (Phase 3). */}
          <ServicesStrip tone="light" />
        </div>
      );
    }

    /*
     * The house composed for giving: the first set (the admin's order) shown
     * wide, the rest as cards, the ritual of presentation as numbered steps, and
     * discovery sets offered as the gift for someone whose scent is unknown.
     */
    case "GIFT": {
      const copy = dict.giftSet;
      const qa = dict.quickAccess;
      const ritual = copy.ritual;
      const [featured, ...others] = products;

      return (
        <div className="ground-obsidian min-h-screen bg-ground-bg">
          <SetsHero
            align="start"
            homeLabel={dict.collections.home}
            eyebrow={copy.eyebrow}
            titleLead={copy.titleLead}
            titleAccent={copy.titleAccent}
            description={copy.description}
            note={copy.note}
            image={{ url: collection.bannerUrl, alt: collection.bannerAlt }}
            primary={{ href: "#sets", label: qa.gift.cta }}
            secondary={{ href: "#ritual", label: qa.gift.ritualCta }}
          />

          <section id="sets" className={`ground-obsidian scroll-mt-20 bg-ground-bg pb-16 pt-16 text-ground md:pb-28 md:pt-24 ${GUTTER}`}>
            <div className="mx-auto max-w-350">
              <Reveal className="mb-8 md:mb-12">
                <p className="eyebrow mb-3 text-ground-accent">{qa.gift.listEyebrow}</p>
                <h2 className="font-heading text-3xl font-normal md:text-5xl">{qa.gift.listHeading}</h2>
              </Reveal>
              {featured ? (
                <>
                  <GiftFeature set={featured} locale={locale} />
                  {others.length > 0 ? (
                    <div className={`mt-4 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 ${others.length === 2 ? "" : "lg:grid-cols-3"}`}>
                      {others.map((set, index) => (
                        <Reveal key={set.id} delay={revealStagger(index)} className="h-full">
                          <SetCard set={set} locale={locale} unit="pieces" tone="dark" showCredit={false} />
                        </Reveal>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="py-14 text-center text-[13px] leading-loose text-ground-muted md:py-24">{copy.empty}</p>
              )}
            </div>
          </section>

          <PromiseThread
            id="ritual"
            ground="ground-ivory"
            eyebrow={qa.gift.ritualEyebrow}
            heading={qa.gift.ritualHeading}
            steps={[ritual.presentation, ritual.message, ritual.delivery]}
          />

          <SetsClosing
            copy={qa.gift.closing}
            href="/collections/discovery"
            imageAlt={qa.gift.closingImageAlt}
          />
          {/* The house services close every collection page (Phase 3). */}
          <ServicesStrip tone="light" />
        </div>
      );
    }

    /*
     * Exhaustive against `CollectionKind` minus `FRAGRANCE`: a sixth kind is a
     * compile error here rather than a blank page in production.
     */
    case "FRAGRANCE":
    default: {
      const unreachable: never = collection.kind as never;
      return unreachable;
    }
  }
}

/**
 * The discovery shelf: the sets as large cards, three across from `lg`. Cards
 * align to the top, so opening one card's contents never stretches its
 * neighbours (Fix C).
 */
function SetShelf({
  id,
  eyebrow,
  heading,
  sets,
  locale,
  unit,
  showCredit,
  emptyLabel,
}: {
  id: string;
  eyebrow: string;
  heading: string;
  sets: ProductCardData[];
  locale: Locale;
  unit: "vials" | "pieces";
  showCredit: boolean;
  emptyLabel: string;
}) {
  return (
    <section id={id} className={`scroll-mt-20 py-16 md:py-28 ${GUTTER}`}>
      <div className="mx-auto max-w-350">
        <Reveal className="mb-8 md:mb-12">
          <p className="eyebrow mb-3">{eyebrow}</p>
          <h2 className="font-heading text-3xl font-normal md:text-5xl">{heading}</h2>
        </Reveal>
        {sets.length === 0 ? (
          <p className="py-14 text-center text-[13px] leading-loose text-ground-muted md:py-24">{emptyLabel}</p>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {sets.map((set, index) => (
              <Reveal key={set.id} delay={revealStagger(index)}>
                <SetCard set={set} locale={locale} unit={unit} showCredit={showCredit} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
