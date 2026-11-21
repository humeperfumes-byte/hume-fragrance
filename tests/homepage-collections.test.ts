import test from "node:test";
import assert from "node:assert/strict";
import {
  collectionProducts,
  collectionSlug,
  homepageCollectionSchema,
} from "../lib/homepage-collections";

const collection = {
  id: "christmas-special",
  title: "Christmas Special",
  productIds: ["second", "first"],
};

test("seasonal collections start hidden and require products before publication", () => {
  assert.equal(homepageCollectionSchema.parse(collection).enabled, false);
  assert.equal(homepageCollectionSchema.safeParse({ ...collection, enabled: true, productIds: [] }).success, false);
  assert.equal(homepageCollectionSchema.safeParse({ ...collection, id: "../invalid" }).success, false);
  assert.equal(homepageCollectionSchema.safeParse({ ...collection, theme: "unknown" }).success, false);
  assert.deepEqual(homepageCollectionSchema.parse({ ...collection, productIds: ["first", "first", "second"] }).productIds, ["first", "second"]);
});

test("public seasonal selections preserve admin order and omit unavailable and private products", () => {
  const config = homepageCollectionSchema.parse({
    ...collection,
    productIds: ["second", "private", "sold", "first", "future", "deleted"],
  });
  const catalogue = [
    { id: "first" }, { id: "second" }, { id: "private", visibility: "seo_only" },
    { id: "sold", badges: { soldOut: true } }, { id: "future", badges: { comingSoon: true } },
  ];
  assert.deepEqual(collectionProducts(config, catalogue).map(product => product.id), ["second", "first"]);
});

test("seasonal collection addresses are readable and bounded", () => {
  assert.equal(collectionSlug("  Christmas Special! "), "christmas-special");
  assert.equal(collectionSlug("New Year & Winter"), "new-year-winter");
  assert.ok(collectionSlug("x ".repeat(100)).length <= 80);
  assert.ok(!collectionSlug("x ".repeat(100)).endsWith("-"));
});
