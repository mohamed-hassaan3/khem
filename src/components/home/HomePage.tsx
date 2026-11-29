import ClassicHome from "@/src/components/home/classic/ClassicHome";
import GalleryHome from "@/src/components/home/gallery/GalleryHome";
import { loadHomeData } from "@/src/components/home/home-data";
import type { Locale } from "@/src/lib/i18n/config";
import type { HomeStyle } from "@/src/lib/landing-sections";

/**
 * The home page in a given style. Both styles draw the same data from one
 * loader; the style decides only the layout. `EDITORIAL` is the stored name of
 * the Gallery style (prompts/home-page-gallery-style.md).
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
    <GalleryHome data={data} />
  ) : (
    <ClassicHome data={data} />
  );
}
