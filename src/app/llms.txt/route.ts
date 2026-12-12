import { MERCH_PAGE_FACETS } from "@/src/lib/facets";
import { SCENT_FAMILIES_PATH } from "@/src/constants/navigation-pages";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { SITE_URL } from "@/src/lib/i18n/metadata";
import { SCENT_PROFILE_SLUGS } from "@/src/lib/scent-profiles";
import { ORGANIZATION_DESCRIPTION } from "@/src/lib/structured-data";
import { getLlmsData, type LlmsCollection, type LlmsProduct } from "@/src/services/llms";
import { getScentProfile } from "@/src/services/products";

/**
 * `/llms.txt` — the shop described for language models (https://llmstxt.org),
 * generated from the catalogue (prompts/seo-ai-search.md, D6).
 *
 * It replaced a hand-written `public/llms.txt` with two links. Built from the
 * same strict reads as the sitemap, so it lists exactly the canonical pages:
 * a collection represented by its category (`getCollectionShelf()`, D1) is not
 * listed apart from it, and nothing unpublished or archived appears.
 *
 * **No prices.** The storefront renders six display currencies and promotions
 * change the figure; a price copied into a text file is a second, staler
 * answer. The file points at the product pages, which carry the price.
 *
 * At the root of `app/` like `sitemap.ts`: `src/proxy.ts` excludes `.txt` from
 * its matcher, so the request is never rewritten into the `/en/*` tree.
 *
 * Fresh on the hour, and on demand with the sitemap (`revalidateSitemap()` in
 * `src/lib/admin/revalidate.ts`). A failed read throws — see
 * `src/services/llms.ts` for what that does.
 */
export const revalidate = 3600;

/** The house's own pages. Names are the pages' headings, not claims. */
const HOUSE_PAGES: { path: string; name: string }[] = [
  { path: "/heritage", name: "Heritage" },
  { path: "/craftsmanship", name: "Craftsmanship" },
  { path: "/ingredients", name: "Ingredients" },
  { path: "/about", name: "About" },
  { path: "/stockists", name: "Stockists" },
  { path: "/contact", name: "Contact" },
  { path: "/journal", name: "Journal" },
  { path: "/new-arrival", name: "New Arrival" },
];

/** One line of text: stored copy may hold newlines or runs of spaces. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function link(name: string, path: string, description?: string): string {
  const note = description ? oneLine(description) : "";
  return `- [${oneLine(name)}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
}

export async function GET(): Promise<Response> {
  const [{ categories, collections, products, articles }, dict] = await Promise.all([
    getLlmsData(),
    getDictionary("en"),
  ]);

  const productsOf = (collection: LlmsCollection): LlmsProduct[] =>
    products.filter((product) => product.collectionSlug === collection.slug);

  const lines: string[] = [
    "# KHEM Perfumes",
    "",
    `> ${ORGANIZATION_DESCRIPTION}`,
    "",
    "Every page below also exists in Arabic at the same path under `/ar` " +
      `(for example ${SITE_URL}/ar/collections). Product pages show the current ` +
      "price and availability.",
  ];

  /*
   * One section per enabled category, in the shop's order: its shelf pages,
   * then its products. A category with a single collection lists only itself —
   * the collection page names the category as canonical.
   */
  const listed = new Set<string>();
  for (const category of categories) {
    const own = collections.filter((collection) => collection.categorySlug === category.slug);
    lines.push("", `## ${oneLine(category.name)}`, "");
    lines.push(link(category.name, `/collections/${category.slug}`, category.description));
    if (own.length > 1) {
      for (const collection of own) {
        lines.push(link(collection.name, `/collections/${collection.slug}`, collection.description));
      }
    }
    for (const collection of own) {
      listed.add(collection.slug);
      for (const product of productsOf(collection)) {
        lines.push(link(product.name, product.path, product.description));
      }
    }
  }

  // A collection whose category is switched off still renders a page.
  const orphans = collections.filter(
    (collection) => !listed.has(collection.slug) && productsOf(collection).length > 0,
  );
  if (orphans.length > 0) {
    lines.push("", "## More collections", "");
    for (const collection of orphans) {
      lines.push(link(collection.name, `/collections/${collection.slug}`, collection.description));
      for (const product of productsOf(collection)) {
        lines.push(link(product.name, product.path, product.description));
      }
    }
  }

  // Cuts across the catalogue: best sellers and the scent families.
  const profiles = await Promise.all(
    SCENT_PROFILE_SLUGS.map(async (slug) => {
      const copy = dict.collections.scentProfiles[slug];
      const stored = await getScentProfile("en", slug);
      return link(stored?.name ?? copy.name, `/collections/${slug}`, stored?.description ?? copy.description);
    }),
  );
  const families = dict.editions.families.page;
  lines.push(
    "",
    "## Browse",
    "",
    ...MERCH_PAGE_FACETS.map((facet) => {
      const copy = dict.collections.merchPages[facet];
      return link(copy.name, `/collections/${facet}`, copy.meta.description);
    }),
    link(families.title, SCENT_FAMILIES_PATH, families.metaDescription),
    ...profiles,
  );

  lines.push("", "## The house", "", ...HOUSE_PAGES.map((page) => link(page.name, page.path)));

  if (articles.length > 0) {
    lines.push(
      "",
      "## Journal",
      "",
      ...articles.map((article) => link(article.title, `/journal/${article.slug}`, article.excerpt)),
    );
  }

  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
