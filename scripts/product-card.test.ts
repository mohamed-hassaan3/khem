import assert from "node:assert/strict";
import test from "node:test";

import { accordKey, cardKicker, cardPyramid, showsEpigraphOnFront, type NotesPyramid } from "../src/lib/product-card";
import { orderScentProfiles } from "../src/lib/scent-profiles";
import { en } from "../src/lib/i18n/dictionaries/en";

const labels = en.product;

test("kicker: perfumes state their collection", () => {
  assert.equal(
    cardKicker({ productType: "PERFUME", collectionKind: "FRAGRANCE", collectionName: "Signature" }, labels),
    "Signature",
  );
  assert.equal(
    cardKicker({ productType: null, collectionKind: "FRAGRANCE", collectionName: "Noir" }, labels),
    "Noir",
  );
});

test("kicker: mists and sets state their type", () => {
  assert.equal(
    cardKicker({ productType: "HAIR_MIST", collectionKind: "BODY", collectionName: "Hair Mist" }, labels),
    labels.productTypes.HAIR_MIST,
  );
  assert.equal(
    cardKicker({ productType: "BODY_MIST", collectionKind: "BODY", collectionName: "Body Mists" }, labels),
    labels.productTypes.BODY_MIST,
  );
  assert.equal(
    cardKicker({ productType: "BOX", collectionKind: "DISCOVERY", collectionName: "Discovery Sets" }, labels),
    labels.collectionKinds.DISCOVERY,
  );
  assert.equal(
    cardKicker({ productType: "GIFT", collectionKind: "GIFT", collectionName: "Gift Sets" }, labels),
    labels.collectionKinds.GIFT,
  );
});

test("the product's own line is on the front in Noir only", () => {
  assert.equal(showsEpigraphOnFront({ collectionSlug: "noir", subtitle: "The oil of the Delta" }), true);
  assert.equal(showsEpigraphOnFront({ collectionSlug: "noir", subtitle: null }), false);
  assert.equal(showsEpigraphOnFront({ collectionSlug: "noir", subtitle: "  " }), false);
  assert.equal(showsEpigraphOnFront({ collectionSlug: "signature", subtitle: "Sacred temple incense" }), false);
});

test("families follow the canonical order, unknown and duplicate slugs dropped", () => {
  assert.deepEqual(orderScentProfiles(["woody", "fresh", "oriental"]), ["oriental", "fresh", "woody"]);
  assert.deepEqual(orderScentProfiles(["gourmand", "smoky", "gourmand"]), ["gourmand"]);
  assert.deepEqual(orderScentProfiles([]), []);
});

const onyx: NotesPyramid = { top: ["Frankincense"], heart: ["Black Oud"], base: ["Amber"] };
const pyramids = new Map([[accordKey("Onyx Night"), onyx]]);
const empty = { topNotes: [], heartNotes: [], baseNotes: [] };

test("a mist without notes borrows its namesake perfume's pyramid", () => {
  assert.deepEqual(cardPyramid({ name: "ONYX NIGHT", productType: "HAIR_MIST", ...empty }, pyramids), onyx);
  assert.deepEqual(cardPyramid({ name: " onyx night ", productType: "BODY_MIST", ...empty }, pyramids), onyx);
});

test("own notes win; no namesake or not a mist means no borrowed pyramid", () => {
  const own = cardPyramid(
    { name: "ONYX NIGHT", productType: "BODY_MIST", topNotes: ["Pepper"], heartNotes: [], baseNotes: [] },
    pyramids,
  );
  assert.deepEqual(own, { top: ["Pepper"], heart: [], base: [] });
  assert.equal(cardPyramid({ name: "Lotus Dusk", productType: "HAIR_MIST", ...empty }, pyramids), null);
  assert.equal(cardPyramid({ name: "Onyx Night", productType: "BOX", ...empty }, pyramids), null);
  assert.equal(cardPyramid({ name: "Onyx Night", productType: null, ...empty }, pyramids), null);
});
