import assert from "node:assert/strict";
import test from "node:test";

import { saveOilsStorySchema, saveProductStorySchema } from "../src/schemas/story";

const materials = [
  { tier: "TOP", ingredientId: "frankincense", line: "Smoke without heat.", line_ar: "" },
  { tier: "HEART", ingredientId: "", line: "", line_ar: "" },
  { tier: "BASE", ingredientId: "oud", line: "", line_ar: "" },
];

test("a perfume story accepts a Cloudinary film and blank optional fields", () => {
  const parsed = saveProductStorySchema.safeParse({
    slug: "onyx-night",
    filmUrl: "https://res.cloudinary.com/co1xzkhf/video/upload/KHEM-ESSENCE-indoor.mp4",
    bottleCutoutUrl: "",
    bottleCutoutAlt: "",
    bottleCutoutAlt_ar: "",
    materials,
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.bottleCutoutUrl, null);
    assert.equal(parsed.data.materials[1].ingredientId, null, "a blank stage means no material");
    assert.equal(parsed.data.materials[0].line_ar, null);
  }
});

test("a perfume story refuses a film that is not a Cloudinary video", () => {
  const parsed = saveProductStorySchema.safeParse({ slug: "onyx-night", filmUrl: "https://youtube.com/watch?v=x", materials });
  assert.equal(parsed.success, false);
});

test("a perfume story needs exactly the three stages, once each", () => {
  const twice = [materials[0], materials[0], materials[2]];
  assert.equal(saveProductStorySchema.safeParse({ slug: "x", materials: twice }).success, false);
  assert.equal(saveProductStorySchema.safeParse({ slug: "x", materials: materials.slice(0, 2) }).success, false);
});

const step = (id: string, imageUrl: string) => ({
  id, title: "T", title_ar: "", body: "B", body_ar: "", imageUrl, imageAlt: "", imageAlt_ar: "",
});
const story = (steps: ReturnType<typeof step>[]) => ({
  eyebrow: "E", eyebrow_ar: "", title: "T", title_ar: "", body: "B", body_ar: "",
  pillars: [0, 1, 2].map(() => ({ title: "P", title_ar: "", text: "L", text_ar: "" })),
  steps,
});

test("oils steps accept site photographs and hosted images, not arbitrary paths", () => {
  assert.equal(saveOilsStorySchema.safeParse(story([step("botanicals", "/home/gallery/craft.jpg")])).success, true);
  assert.equal(saveOilsStorySchema.safeParse(story([step("grasse", "")])).success, true);
  assert.equal(saveOilsStorySchema.safeParse(story([step("x", "/../../etc/passwd")])).success, false);
  assert.equal(saveOilsStorySchema.safeParse(story([step("x", "http://evil.example/a.jpg")])).success, false);
});

test("oils step ids are safe to use in a filter", () => {
  assert.equal(saveOilsStorySchema.safeParse(story([step("ok-1", "")])).success, true);
  assert.equal(saveOilsStorySchema.safeParse(story([step('x"),or(id.neq.', "")])).success, false);
});
