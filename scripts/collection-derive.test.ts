import assert from "node:assert/strict";
import test from "node:test";

import {
  accordsFor,
  editionMeta,
  frequentNotes,
  postersFor,
  setsNaming,
  spotlightPicks,
} from "../src/lib/collections/derive";
import type { Ingredient } from "../src/types/content";

test("ticker: most frequent notes first, ties in first-seen order, case folded", () => {
  const notes = frequentNotes([
    { topNotes: ["Bergamot", "Saffron"], heartNotes: ["Rose"], baseNotes: ["Amber"] },
    { topNotes: ["bergamot"], heartNotes: ["Jasmine"], baseNotes: ["Amber", " "] },
  ]);
  assert.deepEqual(notes, ["Bergamot", "Amber", "Saffron", "Rose", "Jasmine"]);
  assert.deepEqual(frequentNotes([{ topNotes: ["A", "B", "C"], heartNotes: [], baseNotes: [] }], 2), ["A", "B"]);
  assert.deepEqual(frequentNotes([]), []);
});

const ingredient = (slug: string, usedIn: string[], url = "https://x/i.jpg"): Ingredient => ({
  id: slug,
  name: slug,
  slug,
  latinName: "",
  origin: "",
  rarity: "",
  priceTier: 1,
  description: "",
  facts: [],
  image: { url, alt: slug },
  usedIn: usedIn.map((s) => ({ name: s, slug: s, collectionKind: "FRAGRANCE", productType: "PERFUME" })),
});

test("posters: only materials used by the page's products, with a photograph, in library order", () => {
  const library = [
    ingredient("oud", ["onyx-night"]),
    ingredient("lotus", ["silk-serenity"]),
    ingredient("myrrh", ["kyphi"]),
    ingredient("rose", ["onyx-night"], ""),
  ];
  assert.deepEqual(
    postersFor(library, ["onyx-night", "silk-serenity"]).map((i) => i.slug),
    ["oud", "lotus"],
  );
  assert.deepEqual(postersFor(library, ["nothing"]), []);
  assert.equal(postersFor(library, ["onyx-night", "silk-serenity", "kyphi"], 2).length, 2);
});

test("spotlight: in stock first, then best sellers, then catalogue order; no repeats", () => {
  const p = (id: string, isBestseller: boolean, inventory: number) => ({ id, slug: id, isBestseller, inventory });
  const picks = spotlightPicks([p("a", false, 5), p("b", true, 0), p("c", true, 3), p("d", false, 2)], 3);
  assert.deepEqual(picks.map((x) => x.id), ["c", "a", "d"]);
  assert.deepEqual(spotlightPicks([], 2), []);
});

test("accords: a perfume with its namesake mists; perfumes without mists left out", () => {
  const item = (name: string, productType: "PERFUME" | "BODY_MIST" | "HAIR_MIST") => ({ name, productType });
  const accords = accordsFor(
    [item("Onyx Night", "PERFUME"), item("Kyphi", "PERFUME"), item("Silk Serenity", "PERFUME")],
    [item("ONYX NIGHT", "BODY_MIST"), item("ONYX NIGHT", "HAIR_MIST"), item("SILK SERENITY", "HAIR_MIST")],
  );
  assert.deepEqual(
    accords.map((a) => [a.key, a.bodyMist?.productType ?? null, a.hairMist?.productType ?? null]),
    [
      ["onyx night", "BODY_MIST", "HAIR_MIST"],
      ["silk serenity", null, "HAIR_MIST"],
    ],
  );
});

test("meta: count, shared volume or null, lowest unit price", () => {
  const promo = { priceInCents: 900, listPriceInCents: 1000, percentOff: 10, label: "Sale" };
  const meta = editionMeta([
    { volumeMl: 100, priceInCents: 1470, promotion: null },
    { volumeMl: 100, priceInCents: 1000, promotion: promo as never },
  ]);
  assert.deepEqual(meta, { count: 2, volumeMl: 100, fromInCents: 900 });
  assert.equal(editionMeta([{ volumeMl: 50, priceInCents: 1, promotion: null }, { volumeMl: 100, priceInCents: 1, promotion: null }]).volumeMl, null);
  assert.deepEqual(editionMeta([]), { count: 0, volumeMl: null, fromInCents: null });
});

test("sets naming a collection: name, line or contents", () => {
  const set = (name: string, subtitle: string | null, includes: string[] = []) => ({ name, subtitle, includes });
  const sets = [
    set("The Noir Initiation", null),
    set("The Obsidian Coffret", "The Noir chapter, sealed in wax"),
    set("The Complete Library", "All", ["Kyphi (Noir)"]),
    set("The Gilded Offering", "Two full flacons"),
  ];
  assert.deepEqual(setsNaming(sets, "Noir").map((s) => s.name), [
    "The Noir Initiation",
    "The Obsidian Coffret",
    "The Complete Library",
  ]);
  assert.deepEqual(setsNaming(sets, " "), []);
});

test("spotlight: the house's chosen product leads while in stock", () => {
  const p = (id: string, isBestseller: boolean, inventory: number) => ({ id, slug: id, isBestseller, inventory });
  const list = [p("silk", true, 5), p("onyx", false, 5), p("amber", false, 0)];
  assert.deepEqual(spotlightPicks(list, 1, ["onyx"]).map((x) => x.id), ["onyx"]);
  assert.deepEqual(spotlightPicks(list, 1, ["amber"]).map((x) => x.id), ["silk"]);
  assert.deepEqual(spotlightPicks(list, 1, ["missing"]).map((x) => x.id), ["silk"]);
});
