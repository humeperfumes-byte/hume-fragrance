import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, inArray, lt, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, razorpayWebhookEvents } from "@/db/schema";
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
const confirmedStatuses = new Set(["processing", "packed", "shipped", "delivered", "complete"]);
const isGrowthOrder = (order: { status: string; capturedOnline: number; externalReceived: number }) =>
  !["cancelled", "payment_failed", "refunded", "whatsapp_initiated", "payment_pending", "payment_authorized"].includes(order.status)
  && (confirmedStatuses.has(order.status) || order.capturedOnline > 0 || order.externalReceived > 0);
const normalizedPhone = (value: string | null | undefined) => String(value || "").replace(/\D/g, "");
const normalizedEmail = (value: string | null | undefined) => String(value || "").trim().toLowerCase();
const customerKey = (order: { customer: { phone: string | null; email: string | null } }) => normalizedPhone(order.customer.phone) || normalizedEmail(order.customer.email);
const orderDiscount = (order: { subtotal: number; shippingFee: number; codFee: number; manualAdjustment: number; total: number }) =>
  Math.max(0, order.subtotal + order.shippingFee + order.codFee + order.manualAdjustment - order.total);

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

    const periodMs = Math.max(1, window.until.getTime() - window.since.getTime());
    const previousSince = new Date(window.since.getTime() - periodMs);
    let previousOrderRows = await db.select().from(orders)
      .where(and(gte(orders.createdAt, previousSince), lt(orders.createdAt, window.since)))
      .orderBy(desc(orders.createdAt), desc(orders.id)).limit(MAX_ROWS + 1);
    const previousOrdersTruncated = previousOrderRows.length > MAX_ROWS;
    previousOrderRows = previousOrderRows.slice(0, MAX_ROWS);
    previousOrderRows = filterExcludedAdminRows(previousOrderRows, collectExcludedSessionIds(previousOrderRows));
    if (market === "india") previousOrderRows = previousOrderRows.filter(isIndiaCheckoutSignal);
    if (market === "out_of_india") previousOrderRows = previousOrderRows.filter(order => !isIndiaCheckoutSignal(order));

    const refundOrderIds = [...orderRows, ...previousOrderRows].map(order => order.id);
    const refundRows = refundOrderIds.length ? await db.select({
      id: razorpayWebhookEvents.id,
      localOrderId: razorpayWebhookEvents.localOrderId,
      razorpayRefundId: razorpayWebhookEvents.razorpayRefundId,
      amount: razorpayWebhookEvents.amount,
    }).from(razorpayWebhookEvents)
      .where(and(inArray(razorpayWebhookEvents.localOrderId, refundOrderIds), or(eq(razorpayWebhookEvents.event, "refund.processed"), eq(razorpayWebhookEvents.status, "processed"))))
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

    const toFinanceRow = (order: typeof orders.$inferSelect) => {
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
        acquisitionSource: order.acquisitionSource,
        acquisitionCategory: order.acquisitionCategory,
        acquisitionReferrerHost: order.acquisitionReferrerHost,
        utmSource: order.utmSource,
        utmMedium: order.utmMedium,
        utmCampaign: order.utmCampaign,
        trackingNumber: order.trackingNumber,
        fulfillmentCarrier: order.fulfillmentCarrier,
        deliveredAt: order.deliveredAt,
        capturedAt: order.paymentCapturedAt,
      };
    };
    const rows = orderRows.map(toFinanceRow);
    const previousRows = previousOrderRows.map(toFinanceRow);
    const growthRows = rows.filter(isGrowthOrder);
    const previousGrowthRows = previousRows.filter(isGrowthOrder);
    const summarizeGrowth = (source: typeof growthRows) => {
      const units = source.reduce((sum, order) => sum + order.cart.reduce((lineSum, item) => lineSum + (!item.isGift ? Math.max(0, Number(item.quantity) || 0) : 0), 0), 0);
      const sales = source.reduce((sum, order) => sum + order.total, 0);
      const refunds = source.reduce((sum, order) => sum + order.refunded, 0);
      const itemValue = source.reduce((sum, order) => sum + order.cart.reduce((lineSum, item) => lineSum + (!item.isGift ? Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.price) || 0) : 0), 0), 0);
      return {
        orderCount: source.length, units, sales, netSales: Math.max(0, sales - refunds), refunds,
        itemValue, averageOrderValue: source.length ? sales / source.length : 0,
        discounts: source.reduce((sum, order) => sum + orderDiscount(order), 0),
        couponOrders: source.filter(order => Boolean(order.appliedCouponCode)).length,
        codOrders: source.filter(order => order.cod).length,
        prepaidOrders: source.filter(order => !order.cod).length,
      };
    };
    const growth = summarizeGrowth(growthRows);
    const previousGrowth = summarizeGrowth(previousGrowthRows);

    const allProductIds = [...new Set([...growthRows, ...previousGrowthRows].flatMap(order => order.cart.map(item => item.id).filter(Boolean)))];
    const productRows = allProductIds.length ? await db.select({ id: products.id, category: products.category, categoryId: products.categoryId }).from(products).where(inArray(products.id, allProductIds)) : [];
    const categoryByProduct = new Map(productRows.map(product => [product.id, product.category || product.categoryId || "Uncategorized"]));
    const productStats = new Map<string, { id: string; name: string; size: string; category: string; units: number; itemValue: number; orders: Set<string> }>();
    const categoryStats = new Map<string, { category: string; units: number; itemValue: number; orders: Set<string> }>();
    const collectProducts = (source: typeof growthRows) => {
      for (const order of source) for (const item of order.cart) {
        if (item.isGift) continue;
        const units = Math.max(0, Number(item.quantity) || 0);
        const itemValue = units * Math.max(0, Number(item.price) || 0);
        const id = String(item.id || item.name || "Unknown product");
        const size = String(item.size || "");
        const key = `${id}::${size}`;
        const category = categoryByProduct.get(id) || "Uncategorized";
        const product = productStats.get(key) || { id, name: item.name || "Unknown product", size, category, units: 0, itemValue: 0, orders: new Set<string>() };
        product.units += units; product.itemValue += itemValue; product.orders.add(order.id); productStats.set(key, product);
        const categoryRow = categoryStats.get(category) || { category, units: 0, itemValue: 0, orders: new Set<string>() };
        categoryRow.units += units; categoryRow.itemValue += itemValue; categoryRow.orders.add(order.id); categoryStats.set(category, categoryRow);
      }
    };
    collectProducts(growthRows);
    const currentProducts = [...productStats.values()];
    const currentCategories = [...categoryStats.values()];
    productStats.clear(); categoryStats.clear(); collectProducts(previousGrowthRows);
    const previousProducts = new Map([...productStats.values()].map(product => [`${product.id}::${product.size}`, product]));
    const previousCategories = new Map([...categoryStats.values()].map(category => [category.category, category]));
    const currentProductMap = new Map(currentProducts.map(product => [`${product.id}::${product.size}`, product]));
    const productPerformance = [...new Set([...currentProductMap.keys(), ...previousProducts.keys()])].map(key => {
      const product = currentProductMap.get(key) || previousProducts.get(key)!;
      const previous = previousProducts.get(key);
      const current = currentProductMap.get(key);
      return { id: product.id, name: product.name, size: product.size, category: product.category, units: current?.units || 0, itemValue: current?.itemValue || 0, orderCount: current?.orders.size || 0, previousUnits: previous?.units || 0, previousItemValue: previous?.itemValue || 0 };
    }).sort((a, b) => b.units - a.units || b.itemValue - a.itemValue).slice(0, 100);
    const currentCategoryMap = new Map(currentCategories.map(category => [category.category, category]));
    const categoryPerformance = [...new Set([...currentCategoryMap.keys(), ...previousCategories.keys()])].map(key => {
      const current = currentCategoryMap.get(key);
      const previous = previousCategories.get(key);
      return { category: key, units: current?.units || 0, itemValue: current?.itemValue || 0, orderCount: current?.orders.size || 0, previousUnits: previous?.units || 0, previousItemValue: previous?.itemValue || 0 };
    }).sort((a, b) => b.itemValue - a.itemValue || b.units - a.units);

    const currentPhones = [...new Set(growthRows.map(order => normalizedPhone(order.customer.phone)).filter(phone => phone.length >= 7))];
    const currentEmails = [...new Set(growthRows.map(order => normalizedEmail(order.customer.email)).filter(email => email.includes("@")))];
    const historyFilters = [
      ...(currentPhones.length ? [inArray(sql`regexp_replace(coalesce(${orders.phone}, ''), '[^0-9]', '', 'g')`, currentPhones)] : []),
      ...(currentEmails.length ? [inArray(sql`lower(trim(coalesce(${orders.email}, '')))`, currentEmails)] : []),
    ];
    const historyRows = historyFilters.length ? await db.select({ phone: orders.phone, email: orders.email })
      .from(orders).where(and(lt(orders.createdAt, window.since), inArray(orders.status, [...confirmedStatuses]), or(...historyFilters))).limit(MAX_ROWS + 1) : [];
    const historyTruncated = historyRows.length > MAX_ROWS;
    const returningPhones = new Set(historyRows.map(row => normalizedPhone(row.phone)).filter(phone => phone.length >= 7));
    const returningEmails = new Set(historyRows.map(row => normalizedEmail(row.email)).filter(email => email.includes("@")));
    const customerStats = new Map<string, { orders: number; sales: number; units: number; returning: boolean }>();
    for (const order of growthRows) {
      const key = customerKey(order);
      if (!key) continue;
      const customer = customerStats.get(key) || { orders: 0, sales: 0, units: 0, returning: (normalizedPhone(order.customer.phone).length >= 7 && returningPhones.has(normalizedPhone(order.customer.phone))) || (Boolean(normalizedEmail(order.customer.email)) && returningEmails.has(normalizedEmail(order.customer.email))) };
      customer.orders++; customer.sales += Math.max(0, order.total - order.refunded); customer.units += order.cart.reduce((sum, item) => sum + (!item.isGift ? Math.max(0, Number(item.quantity) || 0) : 0), 0);
      if (customer.orders > 1) customer.returning = true;
      customerStats.set(key, customer);
    }
    const customerRows = [...customerStats.values()];
    const customerMix = {
      customers: customerRows.length,
      returningCustomers: customerRows.filter(customer => customer.returning).length,
      newCustomers: customerRows.filter(customer => !customer.returning).length,
      returningSales: customerRows.filter(customer => customer.returning).reduce((sum, customer) => sum + customer.sales, 0),
      newCustomerSales: customerRows.filter(customer => !customer.returning).reduce((sum, customer) => sum + customer.sales, 0),
      returningOrderCount: customerRows.filter(customer => customer.returning).reduce((sum, customer) => sum + customer.orders, 0),
      newCustomerOrderCount: customerRows.filter(customer => !customer.returning).reduce((sum, customer) => sum + customer.orders, 0),
      historyTruncated,
    };

    const groupOrders = (source: typeof growthRows, getLabel: (order: typeof growthRows[number]) => string) => {
      const grouped = new Map<string, { label: string; orders: number; sales: number; units: number; discounts: number }>();
      for (const order of source) {
        const label = getLabel(order);
        const row = grouped.get(label) || { label, orders: 0, sales: 0, units: 0, discounts: 0 };
        row.orders++; row.sales += Math.max(0, order.total - order.refunded); row.discounts += orderDiscount(order);
        row.units += order.cart.reduce((sum, item) => sum + (!item.isGift ? Math.max(0, Number(item.quantity) || 0) : 0), 0);
        grouped.set(label, row);
      }
      return [...grouped.values()].sort((a, b) => b.sales - a.sales);
    };
    const sourcePerformance = groupOrders(growthRows, order => order.utmSource ? `${order.utmSource}${order.utmMedium ? ` / ${order.utmMedium}` : ""}` : order.acquisitionSource || order.acquisitionCategory || order.acquisitionReferrerHost || "Direct / unknown").slice(0, 30);
    const campaignPerformance = groupOrders(growthRows.filter(order => Boolean(order.utmCampaign)), order => order.utmCampaign || "").slice(0, 30);
    const couponPerformance = groupOrders(growthRows.filter(order => Boolean(order.appliedCouponCode)), order => order.appliedCouponCode || "").slice(0, 30);

    const trend = new Map<string, { period: string; orders: number; units: number; sales: number; refunds: number }>();
    for (const order of growthRows) {
      const period = dateKey(new Date(order.createdAt));
      const point = trend.get(period) || { period, orders: 0, units: 0, sales: 0, refunds: 0 };
      point.orders++; point.sales += order.total; point.refunds += order.refunded;
      point.units += order.cart.reduce((sum, item) => sum + (!item.isGift ? Math.max(0, Number(item.quantity) || 0) : 0), 0);
      trend.set(period, point);
    }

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
      limits: { ordersTruncated, eventsTruncated, refundsTruncated, previousOrdersTruncated, historyTruncated, maxRows: MAX_ROWS },
      summary: {
        orderCount: rows.length, activeOrderValue: toINR(orderValueMinor), capturedOnline: toINR(capturedMinor), externalReceived: toINR(externalMinor), refundsProcessed: toINR(refundMinor), netCollected: toINR(capturedMinor + externalMinor - refundMinor),
        openBalance: toINR(sum(openRows.map(row => row.balance))), codAwaitingDelivery: toINR(codOpenMinor), deliveredCodUnverified: toINR(deliveredCodUnverifiedMinor),
        paymentExceptions: exceptions.length, unmatchedWebhooks: events.filter(event => !event.matched).length,
        webhookCount: events.length, paymentEvents: paymentEvents.length, refundEvents: refundEvents.length, disputeEvents: disputeEvents.length,
        settlementProcessed: toINR(settlements), gatewayFeeRecorded: toINR(providerFees.feeMinor), gatewayTaxRecorded: toINR(providerFees.taxMinor), feePaymentsRecorded: feeByPayment.size,
      },
      growth,
      comparison: { from: previousSince.toISOString(), to: window.since.toISOString(), growth: previousGrowth },
      trend: [...trend.values()].sort((a, b) => a.period.localeCompare(b.period)),
      productPerformance,
      categoryPerformance,
      customerMix,
      sourcePerformance,
      campaignPerformance,
      couponPerformance,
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
