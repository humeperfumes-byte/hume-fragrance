import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { checkoutDrafts, orders, secureCheckoutSessions } from "@/db/schema";
import { readBoundedJson } from "./bounded-request-body";
import { isMagicCheckoutOrder, magicAbandonmentSchema, verifiedMagicOrderDetails } from "./magic-checkout";
import { normalizeIndianMobile } from "./phone";

const headers = { "Cache-Control": "private, no-store" };

export async function syncMagicCheckoutDetails(orderId: string, providerId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order || !isMagicCheckoutOrder(order) || order.razorpayOrderId !== providerId) throw new Error("Magic Checkout ownership mismatch");
  const key = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret) throw new Error("Razorpay credentials unavailable");
  const response = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(providerId)}`, { headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` }, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (!response.ok) throw new Error("Magic Checkout details could not be verified");
  const details = verifiedMagicOrderDetails(await response.json(), order);
  await db.transaction(async tx => {
    await tx.execute(sql`SELECT set_config('lock_timeout','5s',true),set_config('statement_timeout','10s',true)`);
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${order.sessionId}))`);
    const [latest] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!latest || !isMagicCheckoutOrder(latest) || latest.razorpayOrderId !== providerId || latest.grandTotal !== order.grandTotal || latest.shippingFee !== order.shippingFee) throw new Error("Magic Checkout changed during verification");
    // Replayed callbacks never overwrite an already paid or fulfilled address.
    if (latest.paymentCapturedAt || !["payment_pending", "payment_authorized", "payment_failed"].includes(latest.status)) return;
    await tx.update(orders).set({ ...details, updatedAt: new Date() }).where(eq(orders.id, orderId));
    const [session] = await tx.select({ details: secureCheckoutSessions.details }).from(secureCheckoutSessions).where(eq(secureCheckoutSessions.id, order.sessionId)).limit(1);
    await tx.update(secureCheckoutSessions).set({ details: { ...session?.details, ...details }, updatedAt: new Date() }).where(eq(secureCheckoutSessions.id, order.sessionId));
    await tx.update(checkoutDrafts).set({ ...details, updatedAt: new Date() }).where(eq(checkoutDrafts.sessionId, order.sessionId));
  });
}

/** Public Razorpay callback: returns fees only; it never mutates an order. */
export async function magicShippingInfo(request: NextRequest) {
  try {
    const raw = request.method === "GET" ? Object.fromEntries(request.nextUrl.searchParams) : await readBoundedJson(request, 16000);
    const { z } = await import("zod");
    const body = z.record(z.string(), z.unknown()).parse(raw);
    const input = z.object({ order_id: z.string().min(1).max(50), razorpay_order_id: z.string().max(100).optional(), addresses: z.array(z.object({ id: z.string().max(100), zipcode: z.string().max(20), country: z.string().max(8), state_code: z.string().max(20).optional() })).min(1).max(10) }).parse(typeof body.addresses === "string" ? { ...body, addresses: JSON.parse(body.addresses) } : body);
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, input.order_id)).limit(1);
    if (!order || !isMagicCheckoutOrder(order) || !order.razorpayOrderId || (input.razorpay_order_id && input.razorpay_order_id.replace(/^order_/, "") !== order.razorpayOrderId.replace(/^order_/, ""))) return NextResponse.json({ error: "Checkout unavailable" }, { status: 404, headers });
    return NextResponse.json({ addresses: input.addresses.map(address => ({ ...address, shipping_methods: [{ id: "hume-standard", name: "Standard delivery", description: "HUME delivery", serviceable: /^in$/i.test(address.country) && /^[1-9]\d{5}$/.test(address.zipcode), shipping_fee: Math.round(Number(order.shippingFee || 0) * 100), cod: false, cod_fee: 0 }] })) }, { headers });
  } catch { return NextResponse.json({ error: "Invalid shipping request" }, { status: 400, headers }); }
}

/** The custom abandonment webhook has no documented standard signature. */
export async function receiveMagicAbandonment(request: NextRequest) {
  const secret = process.env.RAZORPAY_MAGIC_ABANDONED_SECRET;
  const supplied = request.headers.get("x-hume-magic-secret") || request.nextUrl.searchParams.get("key") || "";
  // A separate high-entropy endpoint key is mandatory; never reuse payment keys.
  if (!secret || secret.length < 32) return NextResponse.json({ error: "Webhook unavailable" }, { status: 503, headers });
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(digest(secret), digest(supplied))) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  try {
    const input = magicAbandonmentSchema.parse(await readBoundedJson(request, 64000));
    const sessionId = `magic-abandoned:${digest(input.cart_token || input.token).toString("hex")}`;
    const customer = input.customer, address = customer?.Shipping_address;
    const phone = normalizeIndianMobile(input.phone || address?.Phone || "");
    const fields = {
      fullName: address?.Name || [customer?.first_name, customer?.last_name].filter(Boolean).join(" ").slice(0, 255),
      phone: /^[6-9]\d{9}$/.test(phone) ? phone : null, email: input.email || customer?.email || null,
      addressLine1: address?.Address1 || null, addressLine2: address?.Address2 || null, city: address?.City || null, state: address?.Province || null, pincode: address?.Zip || null,
      cartSnapshot: input.line_items.map((item, i) => ({ id: item.sku || item.product_id || `magic-item-${i}`, name: item.name, price: item.price / 100, quantity: item.quantity, size: item.variant_title || "" })),
      grandTotal: (input.line_items_total / 100).toFixed(2), country: "IN", path: "/checkout", acquisitionSource: "razorpay_magic", acquisitionCategory: "checkout",
      utmSource: input.utm_parameters?.utm_source, utmMedium: input.utm_parameters?.utm_medium, utmCampaign: input.utm_parameters?.utm_campaign,
      utmTerm: input.utm_parameters?.utm_term, utmContent: input.utm_parameters?.utm_content,
      updatedAt: new Date(),
    };
    // Keep unverified recovery data separate from owned/paid checkout records.
    // No remote URL is followed and no reminders are sent by this endpoint.
    await db.insert(checkoutDrafts).values({ id: sessionId, sessionId, status: "partial", pricingBreakdown: { source: "razorpay_magic", imported: true, marketingConsent: "not_provided", amountsVerified: false }, ...fields }).onConflictDoUpdate({ target: checkoutDrafts.sessionId, set: fields, setWhere: and(eq(checkoutDrafts.status, "partial"), eq(checkoutDrafts.leadStatus, "new")) });
    return NextResponse.json({ ok: true }, { headers });
  } catch { return NextResponse.json({ error: "Invalid abandonment data" }, { status: 400, headers }); }
}
