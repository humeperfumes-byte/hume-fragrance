import test from "node:test";
import assert from "node:assert/strict";
import { defaultAdminControls, normalizeAdminControls } from "../lib/admin-settings";
import { MAGIC_PAYMENT_METHOD, isMagicCheckoutOrder, isLocalMagicCheckoutPreview, magicCheckoutReadiness, magicCheckoutLineItems, verifiedMagicOrderDetails, magicOrderReadyForFulfillment } from "../lib/magic-checkout";

Object.assign(process.env, { NODE_ENV: "test", HUME_MAGIC_CHECKOUT_TEST_ENABLED: "true" });

const expected = { id: "hume-fixture", orderNumber: "HF-FIXTURE", razorpayOrderId: "order_fixture", grandTotal: "1050.00", shippingFee: "100.00" };
const provider = () => ({ id: "order_fixture", receipt: "HF-FIXTURE", currency: "INR", amount: 105000, cod_fee: 0, shipping_fee: 10000, notes: { humeOrderId: "hume-fixture", humeCheckout: "magic" }, customer_details: { email: "customer@example.test", contact: "+919900000000", shipping_address: { name: "Fixture Customer", line1: "Fixture street", city: "Kanpur", state: "Uttar Pradesh", zipcode: "208012", country: "in" } } });

test("local Magic preview requires development, explicit opt-in and an exact loopback host", () => {
  const env = { NODE_ENV: "development", HUME_MAGIC_CHECKOUT_PREVIEW: "true" };
  for (const host of ["localhost:3002", "127.0.0.1:3002", "[::1]:3002"]) assert.equal(isLocalMagicCheckoutPreview(host, env), true);
  for (const host of ["", "humefragrance.com", "localhost.example.com", "remote@localhost", "localhost/path"]) assert.equal(isLocalMagicCheckoutPreview(host, env), false);
  for (const NODE_ENV of ["production", "test", undefined]) assert.equal(isLocalMagicCheckoutPreview("localhost:3002", { ...env, NODE_ENV }), false);
  assert.equal(isLocalMagicCheckoutPreview("localhost:3002", { NODE_ENV: "development" }), false);
});

test("Magic Checkout fails closed without an explicit setting, readiness, and matching environment", () => {
  assert.equal(defaultAdminControls.magicCheckoutEnabled, false);
  for (const value of [undefined, "true", 1, false]) assert.equal(normalizeAdminControls({ magicCheckoutEnabled: value }).magicCheckoutEnabled, false);
  assert.equal(normalizeAdminControls({ magicCheckoutEnabled: true }).magicCheckoutEnabled, true);
  assert.ok(magicCheckoutReadiness({}));
  assert.ok(magicCheckoutReadiness({ RAZORPAY_MAGIC_CHECKOUT_READY: "true", RAZORPAY_KEY_ID: "rzp_live_fixture", RAZORPAY_KEY_SECRET: "fixture" }));
  const env = { RAZORPAY_MAGIC_CHECKOUT_READY: "true", RAZORPAY_KEY_ID: "rzp_test_fixture", RAZORPAY_KEY_SECRET: "fixture" };
  assert.equal(magicCheckoutReadiness(env), null);
  assert.ok(magicCheckoutReadiness({ ...env, RAZORPAY_MAGIC_CHECKOUT_MODE: "other" }));
  const live = { ...env, RAZORPAY_MAGIC_CHECKOUT_MODE: "live", RAZORPAY_KEY_ID: "rzp_live_fixture" };
  assert.ok(magicCheckoutReadiness(live));
  assert.equal(magicCheckoutReadiness({ ...live, RAZORPAY_MAGIC_CHECKOUT_LIVE_CONFIRMED: "true" }), null);
});

test("Magic line items retain discounts, separate shipping, free gifts and selected samples", () => {
  const payload = magicCheckoutLineItems({ grandTotal: 1050, shippingFee: 100, cartSnapshot: [{ id: "discovery", name: "Discovery Set", price: 1000, quantity: 1, sampleSelections: [{ name: "Citrus" }, { name: "Oud" }], image: "/images/kit.png" }, { id: "gift", name: "Gift", price: 99, isGift: true, quantity: 1 }] }, "https://www.humefragrance.com");
  assert.equal(payload.line_items_total, 95000);
  assert.equal(payload.shipping_fee, 10000);
  assert.equal(payload.line_items[1].price, 0);
  assert.match(payload.line_items[0].description, /Citrus · Oud/);
  assert.equal(payload.line_items[0].image_url, "https://www.humefragrance.com/images/kit.png");
  assert.equal(payload.line_items.reduce((sum, item) => sum + item.offer_price * item.quantity, 0), payload.line_items_total);
  for (const grandTotal of [NaN, -1, 0, 1200]) assert.throws(() => magicCheckoutLineItems({ grandTotal, shippingFee: 100, cartSnapshot: [{ id: "p", name: "Perfume", price: 1000, quantity: 1 }] }, "https://example.test"));
});

test("discount allocation reconciles fractional rupees across multiple quantities without losing a paisa", () => {
  for (const total of [100.01, 999.99, 1499.57, 1800]) {
    const payload = magicCheckoutLineItems({ grandTotal: total, shippingFee: 0, cartSnapshot: [{ id: "a", name: "A", price: 333.33, quantity: 3 }, { id: "b", name: "B", price: 400.01, quantity: 2 }] }, "https://example.test");
    assert.equal(payload.line_items.reduce((sum, item) => sum + item.offer_price * item.quantity, 0), Math.round(total * 100));
    for (const item of payload.line_items) assert.ok(item.offer_price >= 0 && item.offer_price <= item.price);
  }
});

test("only matching server-fetched orders yield complete Indian delivery details", () => {
  const details = verifiedMagicOrderDetails(provider(), expected);
  assert.equal(details.phone, "9900000000");
  assert.equal(details.fullName, "Fixture Customer");
  assert.equal(details.email, "customer@example.test");
  assert.equal(isMagicCheckoutOrder({ paymentMethod: MAGIC_PAYMENT_METHOD }), true);
  assert.equal(isMagicCheckoutOrder({ paymentMethod: "Razorpay Online Payment" }), false);
  for (const change of [{ id: "order_other" }, { receipt: "another" }, { amount: 104999 }, { amount: 21000 }, { shipping_fee: 0 }, { currency: "USD" }, { cod_fee: 5000 }, { notes: { humeOrderId: "another", humeCheckout: "magic" } }]) assert.throws(() => verifiedMagicOrderDetails({ ...provider(), ...change }, expected));
  for (const change of [{ name: "" }, { zipcode: "123" }, { country: "US" }, { line1: "" }]) {
    const value = provider(); Object.assign(value.customer_details.shipping_address, change);
    assert.throws(() => verifiedMagicOrderDetails(value, expected));
  }
  const missingPhone = provider(); missingPhone.customer_details.contact = "123";
  assert.throws(() => verifiedMagicOrderDetails(missingPhone, expected));
});

test("Magic fulfillment requires both the full captured amount and a complete address", () => {
  const complete = { ...verifiedMagicOrderDetails(provider(), expected), grandTotal: "1050.00", capturedPaymentAmount: "1050.00", paymentCapturedAt: new Date() };
  assert.equal(magicOrderReadyForFulfillment(complete), true);
  for (const change of [{ capturedPaymentAmount: "210" }, { paymentCapturedAt: null }, { addressLine1: "" }, { phone: "123" }]) assert.equal(magicOrderReadyForFulfillment({ ...complete, ...change }), false);
});
