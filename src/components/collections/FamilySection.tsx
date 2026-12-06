import FamilyExplorer from "@/src/components/collections/FamilyExplorer";
import FamilyShelf from "@/src/components/collections/FamilyShelf";
import type { Locale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import type { ScentProfileSlug } from "@/src/lib/scent-profiles";
import { getFamilyPortraits, getFamilyShelves } from "@/src/services/collections";

/**
 * The family explorer with its data — Server Component. Loads the five
 * portraits and the five shelves (three queries in all) and renders each
 * shelf on the server; `<FamilyExplorer>` only switches between them.
 */
export default async function FamilySection({
  locale,
  initial,
  currentPage = null,
}: {
  locale: Locale;
  initial: ScentProfileSlug;
  currentPage?: ScentProfileSlug | null;
}) {
  const dict = await getDictionary(locale);
  const [families, shelves] = await Promise.all([getFamilyPortraits(locale, dict), getFamilyShelves(locale)]);
  const copy = dict.editions;

  return (
    <FamilyExplorer
      families={families}
      initial={initial}
      currentPage={currentPage}
      copy={{ eyebrow: copy.families.eyebrow, title: copy.families.title, open: copy.families.open, label: copy.families.label }}
      shelves={{
        oriental: <FamilyShelf products={shelves.oriental} locale={locale} copy={copy.profile.groups} emptyLabel={dict.collections.empty} />,
        floral: <FamilyShelf products={shelves.floral} locale={locale} copy={copy.profile.groups} emptyLabel={dict.collections.empty} />,
        fresh: <FamilyShelf products={shelves.fresh} locale={locale} copy={copy.profile.groups} emptyLabel={dict.collections.empty} />,
        woody: <FamilyShelf products={shelves.woody} locale={locale} copy={copy.profile.groups} emptyLabel={dict.collections.empty} />,
        gourmand: <FamilyShelf products={shelves.gourmand} locale={locale} copy={copy.profile.groups} emptyLabel={dict.collections.empty} />,
      }}
    />
  );
}
