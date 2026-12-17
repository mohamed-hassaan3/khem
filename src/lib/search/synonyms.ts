/**
 * Everyday words for what the house sells (launch audit, B1).
 *
 * The full-text ranking ANDs every word of the query, so a shopper who types
 * "hair perfume" found nothing: no hair mist contains the word "perfume". The
 * semantic pass would understand them, but it is an enhancement that can time
 * out, and a category word must never come back empty. These phrases are
 * rewritten into the words the catalogue actually uses before the text search
 * runs. The embedding still sees exactly what the shopper typed.
 *
 * Arabic targets are spelled as they are stored (`Collection.name_ar`), shadda
 * included, because the Arabic text-search configuration does not fold marks.
 * Longest phrases first, so "perfume for hair" wins over a shorter overlap.
 */

const PHRASES: ReadonlyArray<readonly [readonly string[], string]> = [
  [
    [
      "perfume for hair",
      "perfume for my hair",
      "fragrance for hair",
      "hair perfume",
      "hair fragrance",
      "hair spray",
      "hair scent",
      "hair parfum",
    ],
    "hair mist",
  ],
  [
    [
      "perfume for body",
      "body perfume",
      "body spray",
      "body splash",
      "body fragrance",
      "body scent",
    ],
    "body mist",
  ],
  [
    [
      "home fragrance",
      "room fragrance",
      "room spray",
      "room mist",
      "home spray",
      "air freshener",
    ],
    "mist",
  ],
  [["samples", "sample", "testers", "tester", "trial size", "mini"], "discovery"],
  [["عطر للشعر", "عطر الشعر", "معطر الشعر", "معطر شعر", "بخاخ الشعر", "سبراي الشعر"], "معطّر الشعر"],
  [["عطر للجسم", "عطر الجسم", "معطر الجسم", "معطر جسم", "بخاخ الجسم", "سبراي الجسم", "بادي سبلاش"], "معطّر الجسم"],
  [["معطر الغرفة", "معطر المنزل", "معطر الجو", "معطر غرف"], "معطّر"],
  [["عينات", "عينة", "تستر"], "الاكتشاف"],
];

/** Flattened, longest first. */
const RULES: ReadonlyArray<readonly [string, string]> = PHRASES.flatMap(([from, to]) =>
  from.map((phrase) => [phrase, to] as const),
).sort((a, b) => b[0].length - a[0].length);

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The query with known phrases replaced, matched as whole words and without
 * regard to case, and whether anything was replaced.
 *
 * A replaced query is a *category* question ("hair perfume" means the Hair
 * Mist range). The caller answers those from the product cards, which carry
 * each product's real collection and format — the stored full-text documents
 * do not say "mist" for three of the four hair mists, and body mists mention
 * hair, so the text index cannot tell the ranges apart.
 */
export function expandSynonyms(query: string): { text: string; isCategory: boolean } {
  let out = query;
  let isCategory = false;
  for (const [phrase, replacement] of RULES) {
    // \b does not understand Arabic letters, so word edges are spaces or ends.
    const pattern = new RegExp(`(^|\\s)${escape(phrase)}(?=\\s|$)`, "giu");
    out = out.replace(pattern, (_, lead: string) => {
      isCategory = true;
      return `${lead}${replacement}`;
    });
  }
  return { text: out.replace(/\s+/g, " ").trim(), isCategory };
}

/**
 * Words that carry no product meaning on their own. Used only by the relaxed
 * in-memory fallback, after an all-words search found nothing: "perfume for a
 * rainy evening" then ranks on "rainy" and "evening".
 */
export const FILLER_WORDS: ReadonlySet<string> = new Set([
  "a", "an", "the", "for", "of", "to", "with", "and", "or", "in", "on", "at", "my", "me",
  "i", "im", "is", "it", "that", "this", "very", "some", "something", "smell", "smells",
  "smelling", "like", "scent", "scents", "perfume", "perfumes", "fragrance", "fragrances",
  "parfum", "cologne", "best", "good", "nice",
  "عطر", "عطور", "رائحة", "ريحة", "ل", "في", "من", "على", "مثل", "مع", "او", "و",
]);
