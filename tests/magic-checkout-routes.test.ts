import test from "node:test";
import assert from "node:assert/strict";
import Module from "node:module";
import { NextRequest, NextResponse } from "next/server";
import { getTableName } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { createCustomerToken } from "../lib/customer-access-token";
import { CHECKOUT_ACTIVE_COOKIE, CHECKOUT_OWNER_COOKIE } from "../lib/secure-checkout-capability";
import { defaultAdminControls } from "../lib/admin-settings";
import { MAGIC_PAYMENT_METHOD } from "../lib/magic-checkout";

// No database URL, credentials, external requests, or notifications are used.
delete process.env.DATABASE_URL;
Object.assign(process.env, { NODE_ENV: "test", HUME_MAGIC_CHECKOUT_TEST_ENABLED: "true", RAZORPAY_KEY_ID: "rzp_test_fixture", RAZORPAY_KEY_SECRET: "fixture-only", RAZORPAY_MAGIC_CHECKOUT_READY: "true", RAZORPAY_MAGIC_CHECKOUT_MODE: "test", RAZORPAY_MAGIC_ABANDONED_SECRET: "fixture-only-abandonment-key-32-characters" });
type Row = Record<string, unknown>;
let store: Record<string, Row[]> = {}, providerOrder: Row | null = null, creations = 0, providerPayments: Row[] = [];
let tail = Promise.resolve();
const owner = createCustomerToken(), capability = createCustomerToken();
const cart = [{ id: "p", name: "Fixture Perfume", price: 1000, size: "50ml", quantity: 1, image: "/icon.png", inspiration: "Fixture", category: "Perfume" }];
const columnKey = (name: string) => name.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
function matches(row: Row, condition: unknown) {
  if (!condition) return true;
  const query = new PgDialect().sqlToQuery(condition as Parameters<PgDialect["sqlToQuery"]>[0]);
  return [...query.sql.matchAll(/"\w+"\."(\w+)" = \$(\d+)/g)].every(match => row[columnKey(match[1])] === query.params[Number(match[2]) - 1]);
}
function query(kind: string, table?: unknown, projection?: Record<string, { name?: string }>) {
  let target = table, data: Row = {}, condition: unknown, maximum = Infinity, conflict: { set?: Row; setWhere?: unknown } | null = null, applied = false, result: Row[] = [];
  const run = () => {
    if (applied) return result; applied = true;
    const name = getTableName(target as Parameters<typeof getTableName>[0]), rows = store[name] || [];
    if (kind === "select") result = rows.filter(row => matches(row, condition)).slice(0, maximum).map(row => projection ? Object.fromEntries(Object.entries(projection).map(([alias, col]) => [alias, row[columnKey(col.name || alias)]])) : structuredClone(row));
    else if (kind === "insert") {
      const existing = rows.find(row => row.id === data.id || data.sessionId && row.sessionId === data.sessionId);
      if (existing && conflict) { if (conflict.set && matches(existing, conflict.setWhere)) Object.assign(existing, structuredClone(conflict.set)); result = [existing]; }
      else { const row = { createdAt: new Date(), updatedAt: new Date(), leadStatus: "new", ...structuredClone(data) }; store[name] = [...rows, row]; result = [row]; }
    } else { result = rows.filter(row => matches(row, condition)); result.forEach(row => Object.assign(row, structuredClone(data))); }
    return result;
  };
  const builder = { from(value: unknown) { target = value; return builder; }, where(value: unknown) { condition = value; return builder; }, limit(value: number) { maximum = value; return builder; }, for() { return builder; }, values(value: Row) { data = value; return builder; }, set(value: Row) { data = value; return builder; }, onConflictDoNothing() { conflict = {}; return builder; }, onConflictDoUpdate(value: { set: Row; setWhere?: unknown }) { conflict = value; return builder; }, returning() { return Promise.resolve(run()); }, then(resolve: (value: Row[]) => unknown, reject?: (error: unknown) => unknown) { return Promise.resolve().then(run).then(resolve, reject); } };
  return builder;
}
interface FixtureDb { select: (projection?: Record<string, { name?: string }>) => ReturnType<typeof query>; insert: (table: unknown) => ReturnType<typeof query>; update: (table: unknown) => ReturnType<typeof query>; execute: () => Promise<never[]>; transaction: <T>(work: (tx: FixtureDb) => Promise<T>) => Promise<T> }
const fakeDb: FixtureDb = { select: (projection?: Record<string, { name?: string }>) => query("select", undefined, projection), insert: (table: unknown) => query("insert", table), update: (table: unknown) => query("update", table), execute: async () => [], async transaction<T>(work: (tx: FixtureDb) => Promise<T>): Promise<T> { const previous = tail; let release!: () => void; tail = new Promise<void>(resolve => { release = resolve; }); await previous; const before = structuredClone(store); try { return await work(fakeDb); } catch (error) { store = before; throw error; } finally { release(); } } };
function reset() {
  creations = 0; providerOrder = null; providerPayments = []; tail = Promise.resolve();
  store = { orders: [], site_settings: [{ key: "admin_controls", value: { ...defaultAdminControls, magicCheckoutEnabled: true } }], secure_checkout_sessions: [{ id: "session-fixture", orderId: "local-fixture", orderNumber: "HF-FIXTURE", tokenHash: capability.hash, ownerHash: owner.hash, cart, details: {}, expiresAt: new Date(Date.now() + 86400000) }], checkout_drafts: [{ id: "draft-fixture", sessionId: "session-fixture", pricingBreakdown: {} }], customer_access_links: [] };
}
const originalFetch = globalThis.fetch;
const ready = (async () => {
  const internal = Module as unknown as { _load: (request: string, parent: unknown, main: boolean) => unknown }, original = internal._load;
  internal._load = function (request, parent, main) {
    const path = request.replace(/\\/g, "/");
    if (request === "server-only") return {};
    if (request === "@/db" || path.endsWith("/db") || path.endsWith("/db/index.ts")) return { db: fakeDb };
    if (request === "next/server") return { NextRequest, NextResponse, after: () => {} };
    if (request === "@/lib/fresh-resume-catalogue" || /\/fresh-resume-catalogue(?:\.ts)?$/.test(path)) return { freshResumeCatalogue: async () => [{ ...cart[0], images: ["/icon.png"], priceCurrency: "INR" }] };
    if (request === "@/lib/growth/store" || path.endsWith("/lib/growth/store.ts")) return { GrowthError: class extends Error {}, growthCoupon: async () => null, referralOffer: async () => null, query: async () => [], settings: async () => ({}), reconcileCustomer: async () => {} };
    if (request === "@/lib/server-error-monitoring" || path.endsWith("/lib/server-error-monitoring.ts")) return { reportServerError: async () => {} };
    return original.call(this, request, parent, main);
  };
  try { return { secure: await import("../lib/secure-checkout"), callbacks: await import("../lib/magic-checkout-server"), start: await import("../app/api/magic-checkout/start/route"), publicSettings: await import("../app/api/settings/route") }; } finally { internal._load = original; }
})();
function req(path: string, body: unknown, validOwner = true, origin = "http://localhost:3002") {
  return new NextRequest(`http://localhost:3002${path}`, { method: "POST", headers: { origin, "Content-Type": "application/json", "x-hume-checkout-token": capability.token, cookie: `${CHECKOUT_ACTIVE_COOKIE}=${capability.token}; ${CHECKOUT_OWNER_COOKIE}=${validOwner ? owner.token : "wrong"}` }, body: JSON.stringify(body) });
}
const checkout = () => ({ checkout: { cartSnapshot: cart, details: {}, checkoutChannel: "razorpay", paymentMethod: MAGIC_PAYMENT_METHOD, status: "payment_pending", grandTotal: 1000, shippingFee: 0 } });
async function providerFetch(url: RequestInfo | URL, init?: RequestInit) {
  const path = String(url);
  assert.ok(path.startsWith("https://api.razorpay.com/v1/"), "Unexpected outbound request");
  if (path.endsWith("/orders") && init?.method === "POST") {
    creations++; const body = JSON.parse(String(init.body));
    providerOrder = { ...body, id: creations === 1 ? "order_fixture" : `order_fixture_${creations}`, status: "created", cod_fee: 0, customer_details: { contact: "+919900000000", email: "fixture@example.test", shipping_address: { name: "Fixture Customer", line1: "Fixture Street", city: "Kanpur", state: "Uttar Pradesh", zipcode: "208012", country: "in" } } };
    return Response.json(providerOrder);
  }
  if (path.endsWith("/payments")) return Response.json({ items: providerPayments });
  if (path.includes("orders?")) return Response.json({ items: providerOrder ? [providerOrder] : [] });
  if (path.endsWith("/orders/order_fixture")) return Response.json(providerOrder);
  throw new Error("Unexpected provider operation: " + path);
}

test("localhost preview shows Magic without changing shared settings and blocks provider creation", async () => {
  const { start, publicSettings } = await ready; reset();
  const previousMode = process.env.NODE_ENV, previousPreview = process.env.HUME_MAGIC_CHECKOUT_PREVIEW;
  Object.assign(process.env, { NODE_ENV: "development", HUME_MAGIC_CHECKOUT_PREVIEW: "true" });
  store.site_settings[0].value = defaultAdminControls;
  globalThis.fetch = providerFetch;
  try {
    const settings = await (await publicSettings.GET()).json();
    assert.equal(settings.magicCheckoutEnabled, false); assert.equal(settings.magicCheckoutPreview, false);
    assert.equal((store.site_settings[0].value as typeof defaultAdminControls).magicCheckoutEnabled, false);
    const blocked = await start.POST(new NextRequest("http://localhost:3002/api/magic-checkout/start", { method: "POST", headers: { host: "localhost:3002" } }));
    assert.equal(blocked.status, 409); assert.match((await blocked.json()).error, /Local preview/);
    assert.equal(creations, 0); assert.equal(store.orders.length, 0);
    const remote = await (await publicSettings.GET()).json();
    assert.equal(remote.magicCheckoutEnabled, false); assert.equal(remote.magicCheckoutPreview, false);
  } finally {
    Object.assign(process.env, { NODE_ENV: previousMode });
    if (previousPreview === undefined) delete process.env.HUME_MAGIC_CHECKOUT_PREVIEW; else process.env.HUME_MAGIC_CHECKOUT_PREVIEW = previousPreview;
    globalThis.fetch = originalFetch;
  }
});

test("Magic preparation rejects missing ownership, foreign origins, and disabled rollout before contacting Razorpay", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", checkout(), false), true)).status, 401);
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", checkout(), true, "https://other.test"), true)).status, 403);
    store.site_settings[0].value = defaultAdminControls;
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true)).status, 409);
    assert.equal(creations, 0); assert.equal(store.orders.length, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("parallel Magic preparation creates one provider order; retries preserve identity and reject mode changes", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    const responses = await Promise.all([secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true), secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true)]);
    for (const response of responses) assert.equal(response.status, 200, JSON.stringify(await response.clone().json()));
    for (const response of responses) {
      const payment = await response.json();
      assert.equal(payment.orderId, "local-fixture"); assert.equal(payment.orderNumber, "HF-FIXTURE"); assert.equal(payment.checkoutSessionId, "session-fixture");
    }
    assert.equal(creations, 1); assert.equal(store.orders.length, 1);
    assert.equal(store.orders[0].paymentMethod, MAGIC_PAYMENT_METHOD); assert.equal(store.orders[0].status, "payment_pending");
    assert.equal(store.secure_checkout_sessions[0].expectedPaymentMinor, 100000);
    assert.equal(providerOrder?.line_items_total, 100000);
    assert.equal((await secure.createSecurePayment(req("/api/create-order", checkout()))).status, 409);
    await assert.rejects(secure.switchSecurePaymentMode("session-fixture", "partial_cod"));
    assert.equal(creations, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test("cart retries cannot silently pay a different saved selection with the same total", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true)).status, 200);
    const changed = { ...checkout().checkout, cartSnapshot: [{ ...cart[0], id: "different-product" }] };
    const rejected = await secure.createSecurePayment(req("/api/magic-checkout/start", { checkout: changed }), true);
    assert.equal(rejected.status, 409); assert.match((await rejected.json()).error, /different selection/);
    assert.equal(creations, 1); assert.equal(store.orders.length, 1);
    const retry = await secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true);
    assert.equal(retry.status, 200); assert.equal((await retry.json()).order_id, "order_fixture");
  } finally { globalThis.fetch = originalFetch; }
});

test("wrong client totals and attempts to request partial COD cannot create Magic payments", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", { checkout: { ...checkout().checkout, grandTotal: 1 } }), true)).status, 409);
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", { checkout: { ...checkout().checkout, paymentMethod: "20% Prepaid + 80% Cash on Delivery" } }), true)).status, 409);
    assert.equal(creations, 0); assert.equal(store.orders.length, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("payment confirmation hydrates verified delivery data; replay never changes a paid address", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    assert.equal((await secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true)).status, 200);
    const payment = { id: "pay_fixture", order_id: "order_fixture", amount: 100000, currency: "INR", status: "captured" };
    providerOrder!.amount = 21000;
    await assert.rejects(secure.finalizeSecurePayment("session-fixture", "local-fixture", payment));
    assert.equal(store.orders[0].paymentCapturedAt, undefined);
    providerOrder!.amount = 100000;
    await secure.finalizeSecurePayment("session-fixture", "local-fixture", payment);
    assert.equal(store.orders[0].status, "processing"); assert.equal(store.orders[0].addressLine1, "Fixture Street"); assert.equal(store.orders[0].capturedPaymentAmount, "1000.00");
    (providerOrder!.customer_details as { shipping_address: { line1: string } }).shipping_address.line1 = "Changed in replay";
    await secure.finalizeSecurePayment("session-fixture", "local-fixture", payment);
    assert.equal(store.orders[0].addressLine1, "Fixture Street");
  } finally { globalThis.fetch = originalFetch; }
});

test("fallback requires ownership and converts only an unpaid Magic order, retaining payment history", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    assert.equal((await secure.fallbackMagicCheckout(req("/fallback", {}, false))).status, 401);
    assert.equal((await secure.fallbackMagicCheckout(req("/fallback", {}, true, "https://other.test"))).status, 403);
    assert.equal((await secure.createSecurePayment(req("/start", checkout()), true)).status, 200);
    const response = await secure.fallbackMagicCheckout(req("/fallback", {}));
    assert.equal(response.status, 200); assert.match((await response.json()).path, /\?checkout=standard$/);
    assert.equal(store.orders[0].paymentMethod, "Razorpay Online Payment"); assert.equal(store.orders[0].razorpayOrderId, null);
    assert.equal(store.orders[0].grandTotal, "1000.00"); assert.equal(store.orders[0].paymentSyncStatus, "unpaid");
    assert.deepEqual((store.checkout_drafts[0].pricingBreakdown as Row).previousPaymentRequests, ["order_fixture"]);
    assert.equal((store.checkout_drafts[0].pricingBreakdown as Row).standardCheckoutFallback, true);
    assert.equal(creations, 1);
    assert.equal((await secure.fallbackMagicCheckout(req("/fallback", {}))).status, 200);
    const standard = { checkout: { ...checkout().checkout, paymentMethod: "Razorpay Online Payment" } };
    assert.equal((await secure.createSecurePayment(req("/standard", standard))).status, 400);
    assert.equal(creations, 1);
    const details = { fullName: "Fallback Customer", phone: "9900000000", addressLine1: "Fallback Street", city: "Kanpur", state: "Uttar Pradesh", pincode: "208012" };
    assert.equal((await secure.saveSecureDraft(req("/draft", { cartSnapshot: cart, details: { fullName: "Partial name" } }))).status, 200);
    assert.equal(store.secure_checkout_sessions[0].details && (store.secure_checkout_sessions[0].details as Row).fullName, "Partial name");
    assert.equal(store.checkout_drafts[0].fullName, "Partial name");
    const created = await secure.createSecurePayment(req("/standard", { checkout: { ...standard.checkout, details } }));
    assert.equal(created.status, 200, JSON.stringify(await created.clone().json())); assert.equal((await created.json()).order_id, "order_fixture_2");
    assert.equal(store.orders.length, 1); assert.equal(store.orders[0].addressLine1, "Fallback Street"); assert.equal(creations, 2);
  } finally { globalThis.fetch = originalFetch; }
});

test("processing or paid Magic requests cannot fall back; an earlier late payment blocks a new charge", async () => {
  const { secure } = await ready; globalThis.fetch = providerFetch;
  try {
    for (const status of ["created", "authorized", "captured"]) {
      reset(); await secure.createSecurePayment(req("/start", checkout()), true);
      providerPayments = [{ id: "pay_old", order_id: "order_fixture", status, amount: 100000, currency: "INR" }];
      assert.equal((await secure.fallbackMagicCheckout(req("/fallback", {}))).status, 409);
      assert.equal(store.orders[0].paymentMethod, MAGIC_PAYMENT_METHOD); assert.equal(store.orders[0].razorpayOrderId, "order_fixture"); assert.equal(creations, 1);
    }
    reset(); await secure.createSecurePayment(req("/start", checkout()), true);
    store.orders[0].paymentSyncStatus = "creating";
    assert.equal((await secure.fallbackMagicCheckout(req("/fallback", {}))).status, 409);
    assert.equal(store.orders[0].paymentMethod, MAGIC_PAYMENT_METHOD);
    store.orders[0].paymentSyncStatus = "pending";
    assert.equal((await secure.fallbackMagicCheckout(req("/fallback", {}))).status, 200);
    providerPayments = [{ id: "pay_late", order_id: "order_fixture", status: "captured", amount: 100000, currency: "INR" }];
    const details = { fullName: "Fallback Customer", phone: "9900000000", addressLine1: "Fallback Street", city: "Kanpur", state: "Uttar Pradesh", pincode: "208012" };
    const blocked = await secure.createSecurePayment(req("/standard", { checkout: { ...checkout().checkout, paymentMethod: "Razorpay Online Payment", details } }));
    assert.equal(blocked.status, 409); assert.equal(creations, 1); assert.equal(store.orders[0].paymentSyncStatus, "payment_review");
  } finally { globalThis.fetch = originalFetch; }
});

test("cart payment retries return the already-paid order instead of creating a fresh purchase", async () => {
  const { secure } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    await secure.createSecurePayment(req("/start", checkout()), true);
    store.orders[0].paymentCapturedAt = new Date(); store.orders[0].capturedPaymentAmount = "1000.00"; store.orders[0].status = "processing";
    const response = await secure.startSecureCheckout(req("/session", { cart, resumePaymentOrderId: "local-fixture" }));
    assert.equal(response.status, 200); const data = await response.json(); assert.equal(data.confirmed, true); assert.match(data.orderPath, /^\/order\//);
    assert.equal(store.orders.length, 1); assert.equal(store.secure_checkout_sessions.length, 1); assert.equal(creations, 1);
    assert.equal((await secure.startSecureCheckout(req("/session", { cart, resumePaymentOrderId: "different-order" }))).status, 409);
    assert.equal((await secure.startSecureCheckout(req("/session", { cart, resumePaymentOrderId: "local-fixture" }, false))).status, 409);
  } finally { globalThis.fetch = originalFetch; }
});

test("shipping callbacks offer only prepaid service and never disclose customer details", async () => {
  const { secure, callbacks } = await ready; reset(); globalThis.fetch = providerFetch;
  try {
    await secure.createSecurePayment(req("/api/magic-checkout/start", checkout()), true);
    const response = await callbacks.magicShippingInfo(req("/shipping", { order_id: "HF-FIXTURE", razorpay_order_id: "fixture", addresses: [{ id: "a", zipcode: "208012", country: "IN" }, { id: "b", zipcode: "10001", country: "US" }] }));
    assert.equal(response.status, 200); const data = await response.json();
    assert.equal(data.addresses[0].shipping_methods[0].cod, false); assert.equal(data.addresses[0].shipping_methods[0].cod_fee, 0); assert.equal(data.addresses[1].shipping_methods[0].serviceable, false);
    assert.doesNotMatch(JSON.stringify(data), /Fixture Customer|fixture@example/);
  } finally { globalThis.fetch = originalFetch; }
});

test("abandonment authentication and repeated events cannot create orders or overwrite an owned checkout", async () => {
  const { callbacks } = await ready; reset();
  const payload = { token: "external-fixture", cart_token: "external-cart", currency: "INR", email: "fixture@example.test", phone: "+919900000000", line_items_total: "100000", line_items: [{ name: "Fixture", price: 100000, quantity: 1, sku: "p" }] };
  assert.equal((await callbacks.receiveMagicAbandonment(req("/abandoned", payload))).status, 401);
  const path = `/abandoned?key=${process.env.RAZORPAY_MAGIC_ABANDONED_SECRET}`;
  for (let i = 0; i < 2; i++) assert.equal((await callbacks.receiveMagicAbandonment(req(path, payload))).status, 200);
  assert.equal(store.orders.length, 0); assert.equal(store.checkout_drafts.length, 2);
  assert.deepEqual(store.checkout_drafts[0].pricingBreakdown, {});
  assert.equal((store.checkout_drafts[1].pricingBreakdown as Row).amountsVerified, false);
});
