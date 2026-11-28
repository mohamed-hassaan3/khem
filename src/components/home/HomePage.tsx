import ClassicHome from "@/src/components/home/classic/ClassicHome";
import EditorialHome from "@/src/components/home/editorial/EditorialHome";
import { loadHomeData } from "@/src/components/home/home-data";
import type { Locale } from "@/src/lib/i18n/config";
import type { HomeStyle } from "@/src/lib/landing-sections";

/**
 * The home page in a given style. Both styles draw the same data from one
 * loader; the style decides only the layout.
 */
export default async function HomePage({
  locale,
  style,
}: {
  locale: Locale;
  style: HomeStyle;
}) {
  const data = await loadHomeData(locale);

  return style === "EDITORIAL" ? (
    <EditorialHome data={data} />
  ) : (
    <ClassicHome data={data} />
  );
}
