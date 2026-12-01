import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, inArray, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, razorpayWebhookEvents } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
import { collectExcludedSessionIds, filterExcludedAdminRows } from "@/lib/admin-data-filters";
import { isIndiaCheckoutSignal, parseAdminMarket } from "@/lib/admin-market";
import { parseAdminTimeWindow } from "@/lib/admin-time-window";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const MAX_ROWS = 5000;
const money = (value: unknown) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};
const minor = (value: unknown) => Math.round(money(value) * 100);
const asRecord = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const getNested = (root: unknown, path: string[]) => path.reduce<unknown>((current, key) => asRecord(current)[key], root);
const numberOrNull = (value: unknown) => Number.isFinite(Number(value)) && value !== null && value !== undefined ? Number(value) : null;
const isCod = (method: string | null) => Boolean(method && /cash\s*on\s*delivery|\bcod\b/i.test(method));
const toINR = (amountMinor: number) => amountMinor / 100;
const dateKey = (value: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(value);

function paymentFee(payload: unknown) {
  const entity = getNested(payload, ["payload", "payment", "entity"]);
  return { feeMinor: numberOrNull(asRecord(entity).fee), taxMinor: numberOrNull(asRecord(entity).tax) };
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminToken(request);
  if (unauthorized) return unauthorized;

  try {
    const params = request.nextUrl.searchParams;
    const window = parseAdminTimeWindow(params.get("hours"), params.get("from"), params.get("to"));
    const market = parseAdminMarket(params.get("market"));
    const rangeMs = window.until.getTime() - window.since.getTime();
    if (!Number.isFinite(rangeMs) || rangeMs < 0 || rangeMs > 366 * 86400000) {
      return NextResponse.json({ error: "Choose a date range of one year or less" }, { status: 400 });
    }

    let orderRows = await db.select().from(orders)
      .where(and(gte(orders.createdAt, window.since), lte(orders.createdAt, window.until)))
      .orderBy(desc(orders.createdAt), desc(orders.id)).limit(MAX_ROWS + 1);
    const ordersTruncated = orderRows.length > MAX_ROWS;
    orderRows = orderRows.slice(0, MAX_ROWS);
    orderRows = filterExcludedAdminRows(orderRows, collectExcludedSessionIds(orderRows));
    if (market === "india") orderRows = orderRows.filter(isIndiaCheckoutSignal);
    if (market === "out_of_india") orderRows = orderRows.filter(order => !isIndiaCheckoutSignal(order));

    const refundRows = orderRows.length ? await db.select({
      id: razorpayWebhookEvents.id,
      localOrderId: razorpayWebhookEvents.localOrderId,
      razorpayRefundId: razorpayWebhookEvents.razorpayRefundId,
      amount: razorpayWebhookEvents.amount,
    }).from(razorpayWebhookEvents)
      .where(and(inArray(razorpayWebhookEvents.localOrderId, orderRows.map(order => order.id)), or(eq(razorpayWebhookEvents.event, "refund.processed"), eq(razorpayWebhookEvents.status, "processed"))))
      .orderBy(desc(razorpayWebhookEvents.receivedAt)).limit(MAX_ROWS + 1) : [];
    const refundsTruncated = refundRows.length > MAX_ROWS;

    const eventRows = await db.select({
      id: razorpayWebhookEvents.id,
      event: razorpayWebhookEvents.event,
      localOrderId: razorpayWebhookEvents.localOrderId,
      orderNumber: razorpayWebhookEvents.orderNumber,
      razorpayOrderId: razorpayWebhookEvents.razorpayOrderId,
      razorpayPaymentId: razorpayWebhookEvents.razorpayPaymentId,
      razorpayRefundId: razorpayWebhookEvents.razorpayRefundId,
      razorpayDisputeId: razorpayWebhookEvents.razorpayDisputeId,
      razorpaySettlementId: razorpayWebhookEvents.razorpaySettlementId,
      status: razorpayWebhookEvents.status,
      amount: razorpayWebhookEvents.amount,
      currency: razorpayWebhookEvents.currency,
      matched: razorpayWebhookEvents.matched,
      receivedAt: razorpayWebhookEvents.receivedAt,
      payload: razorpayWebhookEvents.payload,
    }).from(razorpayWebhookEvents)
      .where(and(gte(razorpayWebhookEvents.receivedAt, window.since), lte(razorpayWebhookEvents.receivedAt, window.until)))
      .orderBy(desc(razorpayWebhookEvents.receivedAt)).limit(MAX_ROWS + 1);
    const eventsTruncated = eventRows.length > MAX_ROWS;
    const events = eventRows.slice(0, MAX_ROWS);

    const refundsByOrder = new Map<string, Map<string, number>>();
    const feeByPayment = new Map<string, { feeMinor: number; taxMinor: number }>();
    const settlementById = new Map<string, number>();
    for (const event of events) {
      if (event.event.startsWith("payment.") && event.razorpayPaymentId) {
        const fee = paymentFee(event.payload);
        if (fee.feeMinor !== null || fee.taxMinor !== null) {
          const old = feeByPayment.get(event.razorpayPaymentId) || { feeMinor: 0, taxMinor: 0 };
          feeByPayment.set(event.razorpayPaymentId, {
            feeMinor: Math.max(old.feeMinor, fee.feeMinor || 0),
            taxMinor: Math.max(old.taxMinor, fee.taxMinor || 0),
          });
        }
      }
      if (event.event === "settlement.processed" && event.razorpaySettlementId) {
        settlementById.set(event.razorpaySettlementId, Math.max(settlementById.get(event.razorpaySettlementId) || 0, Number(event.amount || 0)));
      }
    }
    for (const refund of refundRows.slice(0, MAX_ROWS)) {
      if (!refund.localOrderId) continue;
      const key = refund.razorpayRefundId || refund.id;
      const orderRefunds = refundsByOrder.get(refund.localOrderId) ?? new Map<string, number>();
      orderRefunds.set(key, Math.max(orderRefunds.get(key) || 0, Number(refund.amount || 0)));
      refundsByOrder.set(refund.localOrderId, orderRefunds);
    }

    const rows = orderRows.map(order => {
      const totalMinor = minor(order.grandTotal);
      const capturedMinor = minor(order.capturedPaymentAmount);
      const externalMinor = Math.max(0, Number(order.externalPaymentReceipt?.amountMinor || 0));
      const refundMinor = [...(refundsByOrder.get(order.id)?.values() || [])].reduce((sum, amount) => sum + amount, 0);
      const netCollectedMinor = Math.max(0, capturedMinor + externalMinor - refundMinor);
      const closedWithoutBalance = ["cancelled", "payment_failed", "refunded"].includes(order.status);
      const balanceMinor = closedWithoutBalance ? 0 : Math.max(0, totalMinor - netCollectedMinor);
      const cod = isCod(order.paymentMethod);
      const delivered = Boolean(order.deliveredAt || ["delivered", "complete"].includes(order.status));
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        status: order.status,
        checkoutChannel: order.checkoutChannel,
        paymentMethod: order.paymentMethod,
        paymentSyncStatus: order.paymentSyncStatus,
        customer: { name: order.fullName, phone: order.phone, email: order.email },
        subtotal: money(order.subtotal),
        shippingFee: money(order.shippingFee),
        codFee: money(order.codFee),
        manualAdjustment: money(order.manualAdjustment),
        adjustmentReason: order.adjustmentReason,
        total: toINR(totalMinor),
        capturedOnline: toINR(capturedMinor),
        externalReceived: toINR(externalMinor),
        refunded: toINR(refundMinor),
        netCollected: toINR(netCollectedMinor),
        balance: toINR(balanceMinor),
        cod,
        delivered,
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: order.razorpayPaymentId,
        externalReceipt: order.externalPaymentReceipt,
        appliedCouponCode: order.appliedCouponCode,
        cart: order.cartSnapshot,
        trackingNumber: order.trackingNumber,
        fulfillmentCarrier: order.fulfillmentCarrier,
        deliveredAt: order.deliveredAt,
        capturedAt: order.paymentCapturedAt,
      };
    });

    const included = rows.filter(row => !["cancelled", "payment_failed"].includes(row.status));
    const openRows = rows.filter(row => !row.delivered && (["payment_authorized", "processing", "packed", "shipped"].includes(row.status) || Boolean(row.trackingNumber)));
    const sum = (values: number[]) => values.reduce((total, value) => total + Math.round(value * 100), 0);
    const orderValueMinor = sum(included.map(row => row.total));
    const capturedMinor = sum(rows.map(row => row.capturedOnline));
    const externalMinor = sum(rows.map(row => row.externalReceived));
    const refundMinor = sum(rows.map(row => row.refunded));
    const codOpenMinor = sum(openRows.filter(row => row.cod && !row.delivered).map(row => row.balance));
    const deliveredCodUnverifiedMinor = sum(rows.filter(row => row.cod && row.delivered).map(row => row.balance));
    const exceptionStatuses = new Set(["payment_review", "payment_mismatch", "multiple_captures", "refund_failed", "payment_disputed", "dispute_action_required", "dispute_under_review"]);
    const exceptions = rows.filter(row => exceptionStatuses.has(row.paymentSyncStatus || "") || /disput|refund_failed/i.test(row.status));

    const methodMap = new Map<string, { orders: number; valueMinor: number; collectedMinor: number; refundMinor: number }>();
    const statusMap = new Map<string, { orders: number; valueMinor: number }>();
    const dailyMap = new Map<string, { day: string; orders: number; orderValueMinor: number; collectedMinor: number; refundsMinor: number }>();
    for (const row of rows) {
      const method = row.paymentMethod || "Unspecified";
      const methodRow = methodMap.get(method) || { orders: 0, valueMinor: 0, collectedMinor: 0, refundMinor: 0 };
      methodRow.orders++; methodRow.valueMinor += Math.round(row.total * 100); methodRow.collectedMinor += Math.round(row.netCollected * 100); methodRow.refundMinor += Math.round(row.refunded * 100);
      methodMap.set(method, methodRow);
      const statusRow = statusMap.get(row.status) || { orders: 0, valueMinor: 0 };
      statusRow.orders++; statusRow.valueMinor += Math.round(row.total * 100); statusMap.set(row.status, statusRow);
      const day = dateKey(new Date(row.createdAt));
      const dailyRow = dailyMap.get(day) || { day, orders: 0, orderValueMinor: 0, collectedMinor: 0, refundsMinor: 0 };
      dailyRow.orders++; dailyRow.orderValueMinor += Math.round(row.total * 100); dailyRow.collectedMinor += Math.round(row.netCollected * 100); dailyRow.refundsMinor += Math.round(row.refunded * 100); dailyMap.set(day, dailyRow);
    }

    const paymentEvents = events.filter(event => event.event.startsWith("payment."));
    const refundEvents = events.filter(event => event.event.startsWith("refund."));
    const disputeEvents = events.filter(event => event.event.startsWith("payment.dispute."));
    const settlements = [...settlementById.values()].reduce((sum, value) => sum + value, 0);
    const providerFees = [...feeByPayment.values()].reduce((acc, fee) => ({ feeMinor: acc.feeMinor + fee.feeMinor, taxMinor: acc.taxMinor + fee.taxMinor }), { feeMinor: 0, taxMinor: 0 });

    return NextResponse.json({
      range: { from: window.since.toISOString(), to: window.until.toISOString(), label: window.label }, market,
      limits: { ordersTruncated, eventsTruncated, refundsTruncated, maxRows: MAX_ROWS },
      summary: {
        orderCount: rows.length, activeOrderValue: toINR(orderValueMinor), capturedOnline: toINR(capturedMinor), externalReceived: toINR(externalMinor), refundsProcessed: toINR(refundMinor), netCollected: toINR(capturedMinor + externalMinor - refundMinor),
        openBalance: toINR(sum(openRows.map(row => row.balance))), codAwaitingDelivery: toINR(codOpenMinor), deliveredCodUnverified: toINR(deliveredCodUnverifiedMinor),
        paymentExceptions: exceptions.length, unmatchedWebhooks: events.filter(event => !event.matched).length,
        webhookCount: events.length, paymentEvents: paymentEvents.length, refundEvents: refundEvents.length, disputeEvents: disputeEvents.length,
        settlementProcessed: toINR(settlements), gatewayFeeRecorded: toINR(providerFees.feeMinor), gatewayTaxRecorded: toINR(providerFees.taxMinor), feePaymentsRecorded: feeByPayment.size,
      },
      methods: [...methodMap].map(([method, data]) => ({ method, orders: data.orders, orderValue: toINR(data.valueMinor), netCollected: toINR(data.collectedMinor), refunds: toINR(data.refundMinor) })).sort((a, b) => b.orderValue - a.orderValue),
      statuses: [...statusMap].map(([status, data]) => ({ status, orders: data.orders, orderValue: toINR(data.valueMinor) })).sort((a, b) => b.orders - a.orders),
      daily: [...dailyMap.values()].sort((a, b) => a.day.localeCompare(b.day)).map(row => ({ day: row.day, orders: row.orders, orderValue: toINR(row.orderValueMinor), netCollected: toINR(row.collectedMinor), refunds: toINR(row.refundsMinor) })),
      orders: rows,
      events: events.map(event => {
        const fee = paymentFee(event.payload);
        const settlement = asRecord(getNested(event.payload, ["payload", "settlement", "entity"]));
        const dispute = asRecord(getNested(event.payload, ["payload", "dispute", "entity"]));
        const refund = asRecord(getNested(event.payload, ["payload", "refund", "entity"]));
        return {
        id: event.id, event: event.event, receivedAt: event.receivedAt, localOrderId: event.localOrderId, orderNumber: event.orderNumber,
        razorpayOrderId: event.razorpayOrderId, razorpayPaymentId: event.razorpayPaymentId, razorpayRefundId: event.razorpayRefundId,
        razorpayDisputeId: event.razorpayDisputeId, razorpaySettlementId: event.razorpaySettlementId, status: event.status,
        amount: event.amount === null ? null : Number(event.amount) / 100, currency: event.currency, matched: event.matched,
        fee: fee.feeMinor === null ? null : fee.feeMinor / 100, tax: fee.taxMinor === null ? null : fee.taxMinor / 100,
        settlementUtr: typeof settlement.utr === "string" ? settlement.utr : null,
        disputeReason: typeof dispute.reason_code === "string" ? dispute.reason_code : null,
        refundSpeed: typeof refund.speed_processed === "string" ? refund.speed_processed : typeof refund.speed_requested === "string" ? refund.speed_requested : null,
        };
      }),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin finance report failed", error);
    return NextResponse.json({ error: "Unable to load finance report" }, { status: 500 });
  }
}
