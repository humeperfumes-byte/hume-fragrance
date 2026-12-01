import assert from "node:assert/strict";
import { test } from "node:test";
import { BOUTIQUE_CATEGORIES, BOUTIQUE_PRODUCTS, PRODUCT_BY_ID } from "../components/boutique/catalog";
import { MAX_PROTOTYPE_QUANTITY, PROTOTYPE_CART_KEY, prototypeCartTotal, readPrototypeCart, setPrototypeQuantity } from "../components/boutique/prototype-cart";
import { isBoutiquePrototypePath } from "../lib/boutique-prototype-route";

test("only the prototype route bypasses live shop providers, including region aliases", () => {
  assert.equal(isBoutiquePrototypePath("/boutique"), true);
  assert.equal(isBoutiquePrototypePath("/boutique/"), true);
  assert.equal(isBoutiquePrototypePath("/us/boutique"), true);
  assert.equal(isBoutiquePrototypePath("/ae/boutique/"), true);
  assert.equal(isBoutiquePrototypePath("/"), false);
  assert.equal(isBoutiquePrototypePath("/us"), false);
  assert.equal(isBoutiquePrototypePath("/shop"), false);
  assert.equal(isBoutiquePrototypePath("/boutique-other"), false);
});

test("the room assigns all seven scent families to the requested walls", () => {
  const wallCategories = (wall: string) => BOUTIQUE_CATEGORIES.filter((category) => category.wall === wall).map((category) => category.id);
  assert.deepEqual(wallCategories("left"), ["fresh", "floral"]);
  assert.deepEqual(wallCategories("middle"), ["woody", "spicy", "sweet"]);
  assert.deepEqual(wallCategories("right"), ["oud", "gourmand"]);
  assert.equal(new Set(BOUTIQUE_PRODUCTS.map((product) => product.id)).size, BOUTIQUE_PRODUCTS.length);
  for (const category of BOUTIQUE_CATEGORIES) {
    assert.equal(BOUTIQUE_PRODUCTS.filter((product) => product.category === category.id).length, 4);
  }
});

test("stored prototype carts discard corrupt, removed and invalid entries", () => {
  assert.deepEqual(readPrototypeCart("not-json"), []);
  assert.deepEqual(readPrototypeCart('{"items":[]}'), []);
  const raw = JSON.stringify([null, {}, { productId: "unknown", quantity: 2 }, { productId: "morning-tide", quantity: -3 }, { productId: "morning-tide", quantity: "4" }, { productId: "morning-tide", quantity: 2.8 }]);
  assert.deepEqual(readPrototypeCart(raw), [{ productId: "morning-tide", quantity: 2 }]);
});

test("restoring merges duplicate rows, caps quantities and trusts catalog prices", () => {
  const items = readPrototypeCart(JSON.stringify([
    { productId: "morning-tide", quantity: 8, price: 1 },
    { productId: "morning-tide", quantity: 8, price: 1 },
    { productId: "rose-letter", quantity: 2, price: 1 },
  ]));
  assert.equal(items.length, 2);
  assert.equal(items[0].quantity, MAX_PROTOTYPE_QUANTITY);
  assert.equal(prototypeCartTotal(items), PRODUCT_BY_ID.get("morning-tide")!.price * MAX_PROTOTYPE_QUANTITY + PRODUCT_BY_ID.get("rose-letter")!.price * 2);
});

test("bag edits preserve other rows, enforce limits, and remove a zero-quantity product", () => {
  const initial = [{ productId: "morning-tide", quantity: 2 }, { productId: "rose-letter", quantity: 1 }];
  const increased = setPrototypeQuantity(initial, "morning-tide", 99);
  assert.equal(initial[0].quantity, 2);
  assert.equal(increased[0].quantity, MAX_PROTOTYPE_QUANTITY);
  assert.equal(increased[1].quantity, 1);
  assert.deepEqual(setPrototypeQuantity(increased, "morning-tide", 0), [initial[1]]);
  assert.deepEqual(setPrototypeQuantity(initial, "unknown", 3), initial);
  assert.deepEqual(setPrototypeQuantity(initial, "morning-tide", NaN), initial);
});

test("prototype persistence is explicitly namespaced and round-trips", () => {
  assert.match(PROTOTYPE_CART_KEY, /boutique-prototype/);
  const items = setPrototypeQuantity([], "cedar-ritual", 3);
  assert.deepEqual(readPrototypeCart(JSON.stringify(items)), items);
});
