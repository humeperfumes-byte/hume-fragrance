"use client";

import { Children, useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";

type FinanceOrder = {
  id: string; orderNumber: string; createdAt: string; updatedAt: string; status: string; checkoutChannel: string;
  paymentMethod: string | null; paymentSyncStatus: string | null; customer: { name: string | null; phone: string | null; email: string | null };
  subtotal: number; shippingFee: number; codFee: number; manualAdjustment: number; adjustmentReason: string | null;
  total: number; capturedOnline: number; externalReceived: number; refunded: number; netCollected: number; balance: number;
  cod: boolean; delivered: boolean; razorpayOrderId: string | null; razorpayPaymentId: string | null;
  externalReceipt: { amountMinor: number; method: string; reference: string; recordedAt: string } | null;
  appliedCouponCode: string | null; cart: Array<{ id: string; name: string; size?: string; quantity: number; price: number; isGift?: boolean }>;
  acquisitionSource: string | null; acquisitionCategory: string | null; acquisitionReferrerHost: string | null; utmSource: string | null; utmMedium: string | null; utmCampaign: string | null;
  trackingNumber: string | null; fulfillmentCarrier: string | null; deliveredAt: string | null; capturedAt: string | null;
};
type FinanceEvent = {
  id: string; event: string; receivedAt: string; localOrderId: string | null; orderNumber: string | null;
  razorpayOrderId: string | null; razorpayPaymentId: string | null; razorpayRefundId: string | null; razorpayDisputeId: string | null;
  razorpaySettlementId: string | null; status: string | null; amount: number | null; currency: string | null; matched: boolean;
  fee: number | null; tax: number | null; settlementUtr: string | null; disputeReason: string | null; refundSpeed: string | null;
};
type FinanceReport = {
  range: { from: string; to: string; label: string }; market: string; limits: { ordersTruncated: boolean; eventsTruncated: boolean; refundsTruncated: boolean; previousOrdersTruncated: boolean; historyTruncated: boolean; maxRows: number };
  summary: { orderCount: number; activeOrderValue: number; capturedOnline: number; externalReceived: number; refundsProcessed: number; netCollected: number; openBalance: number; codAwaitingDelivery: number; deliveredCodUnverified: number; paymentExceptions: number; unmatchedWebhooks: number; webhookCount: number; paymentEvents: number; refundEvents: number; disputeEvents: number; settlementProcessed: number; gatewayFeeRecorded: number; gatewayTaxRecorded: number; feePaymentsRecorded: number };
  growth: GrowthMetrics;
  comparison: { from: string; to: string; growth: GrowthMetrics };
  trend: Array<{ period: string; orders: number; units: number; sales: number; refunds: number }>;
  productPerformance: Array<{ id: string; name: string; size: string; category: string; units: number; itemValue: number; orderCount: number; previousUnits: number; previousItemValue: number }>;
  categoryPerformance: Array<{ category: string; units: number; itemValue: number; orderCount: number; previousUnits: number; previousItemValue: number }>;
  customerMix: { customers: number; returningCustomers: number; newCustomers: number; returningSales: number; newCustomerSales: number; returningOrderCount: number; newCustomerOrderCount: number; historyTruncated: boolean };
  sourcePerformance: Array<GrowthGroup>;
  campaignPerformance: Array<GrowthGroup>;
  couponPerformance: Array<GrowthGroup>;
  methods: Array<{ method: string; orders: number; orderValue: number; netCollected: number; refunds: number }>;
  statuses: Array<{ status: string; orders: number; orderValue: number }>;
  daily: Array<{ day: string; orders: number; orderValue: number; netCollected: number; refunds: number }>;
  orders: FinanceOrder[]; events: FinanceEvent[];
};
type GrowthMetrics = { orderCount: number; units: number; sales: number; netSales: number; refunds: number; itemValue: number; averageOrderValue: number; discounts: number; couponOrders: number; codOrders: number; prepaidOrders: number };
type GrowthGroup = { label: string; orders: number; sales: number; units: number; discounts: number };

const panel = "min-w-0 rounded-xl border border-white/10 bg-white/[0.025] p-3";
const button = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-[11px] font-medium text-white/75 hover:bg-white/[0.07] disabled:opacity-40";
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
const count = (value: number) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const date = (value: string | null | undefined) => value ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";
const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const safeCsvCell = (value: unknown) => {
  const raw = String(value ?? "");
  return csvCell(/^[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw);
};
const growthLabel = (current: number, previous: number) => previous > 0 ? `${current >= previous ? "+" : ""}${((current - previous) / previous * 100).toFixed(1)}%` : current > 0 ? "New" : "0%";
const growthDelta = (current: number, previous: number, formatter: (value: number) => string) => {
  const delta = current - previous;
  return `${delta >= 0 ? "+" : "−"}${formatter(Math.abs(delta))} · ${growthLabel(current, previous)}`;
};

function DataTable({ headers, children, empty = "No records" }: { headers: string[]; children: React.ReactNode; empty?: string }) {
  return <div className="max-h-[620px] overflow-auto rounded-lg border border-white/[0.07]"><table className="w-full min-w-max text-left text-[11px]"><thead className="sticky top-0 z-[1] bg-[#171719] text-[9px] uppercase tracking-wide text-white/40"><tr>{headers.map((header) => <th key={header} className="whitespace-nowrap border-b border-white/10 px-3 py-2 font-semibold">{header}</th>)}</tr></thead><tbody>{Children.count(children) ? children : <tr><td colSpan={headers.length} className="px-3 py-8 text-center text-white/35">{empty}</td></tr>}</tbody></table></div>;
}

export default function FinancePage() {
  const params = useSearchParams();
  const [report, setReport] = useState<FinanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"growth" | "products" | "customers" | "channels" | "payments" | "orders" | "events">("growth");
  const [trendMode, setTrendMode] = useState<"week" | "month">("week");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const query = useMemo(() => {
    const next = new URLSearchParams();
    for (const key of ["hours", "from", "to", "market"]) {
      const value = params.get(key);
      if (value) next.set(key, value);
    }
    return next.toString();
  }, [params]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/admin/finance${query ? `?${query}` : ""}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load finance report");
      setReport(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load finance report");
    } finally { setLoading(false); }
  }, [query]);

  useEffect(() => { void load(); }, [load]);

  const filteredOrders = useMemo(() => {
    if (!report) return [];
    const needle = search.trim().toLowerCase();
    return report.orders.filter((order) => {
      const searchable = [order.orderNumber, order.customer.name, order.customer.phone, order.customer.email, order.razorpayOrderId, order.razorpayPaymentId].join(" ").toLowerCase();
      return (!needle || searchable.includes(needle)) && (statusFilter === "all" || order.status === statusFilter) && (paymentFilter === "all" || (paymentFilter === "cod" ? order.cod : !order.cod));
    });
  }, [report, search, statusFilter, paymentFilter]);

  const trendBuckets = useMemo(() => {
    const buckets = new Map<string, { label: string; sales: number; units: number; orders: number }>();
    for (const point of report?.trend || []) {
      const day = new Date(`${point.period}T00:00:00Z`);
      let key: string;
      let label: string;
      if (trendMode === "month") {
        key = point.period.slice(0, 7);
        label = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));
      } else {
        const monday = new Date(day);
        monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
        key = monday.toISOString().slice(0, 10);
        label = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(monday);
      }
      const bucket = buckets.get(key) || { label, sales: 0, units: 0, orders: 0 };
      bucket.sales += Math.max(0, point.sales - point.refunds); bucket.units += point.units; bucket.orders += point.orders;
      buckets.set(key, bucket);
    }
    return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
  }, [report?.trend, trendMode]);

  const exportOrders = () => {
    if (!report) return;
    const rows = tab === "events"
      ? [["Received (IST)", "Event", "Order", "Status", "Amount INR", "Fee INR", "Tax INR", "Payment ID", "Refund ID", "Settlement ID", "Settlement UTR", "Dispute ID", "Dispute reason", "Refund speed", "Matched"], ...report.events.map(event => [date(event.receivedAt), event.event, event.orderNumber || event.localOrderId, event.status, event.amount, event.fee, event.tax, event.razorpayPaymentId, event.razorpayRefundId, event.razorpaySettlementId, event.settlementUtr, event.razorpayDisputeId, event.disputeReason, event.refundSpeed, event.matched ? "yes" : "no"]) ]
      : tab === "products"
      ? [["Product", "Size", "Category", "Units", "Prior units", "Item value INR", "Prior item value INR", "Orders"], ...report.productPerformance.map(row => [row.name, row.size, row.category, row.units, row.previousUnits, row.itemValue, row.previousItemValue, row.orderCount])]
      : tab === "channels"
      ? [["Type", "Source / campaign / coupon", "Orders", "Sales INR", "Units", "Discount value INR"], ...[...report.sourcePerformance.map(row => ({ type: "Source", row })), ...report.campaignPerformance.map(row => ({ type: "Campaign", row })), ...report.couponPerformance.map(row => ({ type: "Coupon", row }))].map(({ type, row }) => [type, row.label, row.orders, row.sales, row.units, row.discounts])]
      : tab === "growth"
      ? [["Period", "Orders", "Units", "Sales INR", "Refunds INR"], ...report.trend.map(row => [row.period, row.orders, row.units, row.sales, row.refunds])]
      : [["Order", "Created (IST)", "Customer", "Phone", "Email", "Status", "Payment method", "Order total INR", "Razorpay captured INR", "External received INR", "Refunded INR", "Net collected INR", "Balance INR", "Payment sync", "Razorpay order ID", "Razorpay payment ID"], ...filteredOrders.map(order => [order.orderNumber, date(order.createdAt), order.customer.name, order.customer.phone, order.customer.email, order.status, order.paymentMethod, order.total, order.capturedOnline, order.externalReceived, order.refunded, order.netCollected, order.balance, order.paymentSyncStatus, order.razorpayOrderId, order.razorpayPaymentId])];
    const blob = new Blob([rows.map(row => row.map(safeCsvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `hume-finance-${tab}-${new Date().toISOString().slice(0, 10)}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };

  const summary = report?.summary;
  const paymentCards = [
    ["Orders", count(summary?.orderCount || 0), "All statuses"],
    ["Order value", money(summary?.activeOrderValue || 0), "Excludes cancelled / failed"],
    ["Captured online", money(summary?.capturedOnline || 0), "Razorpay captured"],
    ["External receipts", money(summary?.externalReceived || 0), "Manually recorded"],
    ["Refunds processed", money(summary?.refundsProcessed || 0), "All linked refund dates"],
    ["Net collected", money(summary?.netCollected || 0), "Selected orders · net of refunds"],
    ["Open balance", money(summary?.openBalance || 0), "Across active orders"],
    ["COD awaiting delivery", money(summary?.codAwaitingDelivery || 0), "Due on open COD orders"],
    ["Delivered COD unverified", money(summary?.deliveredCodUnverified || 0), "Delivery status ≠ collection proof"],
    ["Payment exceptions", count(summary?.paymentExceptions || 0), "Review flagged orders"],
    ["Unmatched webhooks", count(summary?.unmatchedWebhooks || 0), "Needs order reconciliation"],
    ["Settlements processed", money(summary?.settlementProcessed || 0), "Events received in range"],
  ] as const;
  const growthCards = [
    ["Sales after refunds", money(report?.growth.netSales || 0), growthDelta(report?.growth.netSales || 0, report?.comparison.growth.netSales || 0, money)],
    ["Confirmed orders", count(report?.growth.orderCount || 0), growthDelta(report?.growth.orderCount || 0, report?.comparison.growth.orderCount || 0, count)],
    ["Units on orders", count(report?.growth.units || 0), growthDelta(report?.growth.units || 0, report?.comparison.growth.units || 0, count)],
    ["Average order value", money(report?.growth.averageOrderValue || 0), growthDelta(report?.growth.averageOrderValue || 0, report?.comparison.growth.averageOrderValue || 0, money)],
    ["Returning customers", `${count(report?.customerMix.returningCustomers || 0)} / ${count(report?.customerMix.customers || 0)}`, `${report?.customerMix.customers ? Math.round(report.customerMix.returningCustomers / report.customerMix.customers * 100) : 0}% of buyers`],
    ["Estimated discounts", money(report?.growth.discounts || 0), `${count(report?.growth.couponOrders || 0)} coupon orders`],
  ] as const;

  return <div className="mx-auto w-full max-w-[1800px] space-y-4 text-white">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-xl font-semibold">Finance & Growth</h1><p className="mt-1 text-xs text-white/45">Order performance · {report?.range.label || "in selected range"} · IST</p></div>
      <div className="flex gap-2"><button type="button" className={button} onClick={exportOrders} disabled={!report || loading}><Download size={13} />Export CSV</button><button type="button" className={button} onClick={() => void load()} disabled={loading}><RefreshCw size={13} className={loading ? "animate-spin" : ""} />Refresh</button></div>
    </div>

    <div className="flex flex-wrap gap-1 border-b border-white/10">
      {([ ["growth", "Growth"], ["products", "Products"], ["customers", "Customers"], ["channels", "Channels & offers"], ["payments", "Payments"], ["orders", `Orders (${count(report?.orders.length || 0)})`], ["events", `Razorpay events (${count(report?.events.length || 0)})`] ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setTab(value)} className={`border-b-2 px-3 py-2 text-xs font-medium ${tab === value ? "border-[#c9b3ff] text-white" : "border-transparent text-white/45 hover:text-white"}`}>{label}</button>)}
    </div>

    {error && <div role="alert" className="flex items-center justify-between rounded-lg border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">{error}<button type="button" className="underline" onClick={() => void load()}>Retry</button></div>}
    {report?.limits.ordersTruncated || report?.limits.eventsTruncated || report?.limits.refundsTruncated || report?.limits.previousOrdersTruncated || report?.limits.historyTruncated ? <div role="status" className="rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-[11px] text-amber-100">Some rows reached the {count(report.limits.maxRows)} record limit. Growth comparisons may be incomplete.</div> : null}

    {tab === "growth" && <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {growthCards.map(([label, value, change]) => <div key={label} className={panel}><p className="text-[9px] font-semibold uppercase tracking-[.13em] text-white/40">{label}</p><p className="mt-2 truncate text-lg font-semibold tabular-nums">{loading ? "—" : value}</p><p className="mt-1 text-[10px] text-[#d5c4ff]">{loading ? "Updating…" : `${change} vs prior`}</p></div>)}
      </div>
      <p className="text-[10px] text-white/40">Sales include shipping and COD fees, less recorded refunds. Product item value is before order-level discounts; discounts are estimated from order totals.</p>
      <section className={panel}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xs font-semibold">Sales and unit trend</h2><div className="flex gap-1">{([ ["week", "Week by week"], ["month", "Month by month"] ] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={trendMode === value} className={`${button} ${trendMode === value ? "border-[#c9b3ff]/40 bg-[#c9b3ff]/10 text-[#ded2ff]" : ""}`} onClick={() => setTrendMode(value)}>{label}</button>)}</div></div>
        <div className="grid gap-4 xl:grid-cols-2">
          {([ ["Sales after refunds", "sales", money], ["Units on confirmed orders", "units", count] ] as const).map(([title, key, formatter]) => {
            const max = Math.max(1, ...trendBuckets.map(bucket => bucket[key]));
            return <div key={title}><div className="mb-2 flex justify-between text-[10px] text-white/40"><span>{title}</span><span>{trendMode === "week" ? "IST weeks" : "IST months"}</span></div><div className="flex h-40 items-end gap-1 overflow-x-auto border-b border-white/10 pb-2">{trendBuckets.map((bucket, index) => <div key={`${bucket.label}-${index}`} className="group relative flex h-full min-w-8 flex-1 flex-col justify-end" title={`${bucket.label} · ${formatter(bucket[key])} · ${count(bucket.orders)} orders`}><div className="w-full rounded-t bg-[#c9b3ff]/75 transition-colors group-hover:bg-[#e2d7ff]" style={{ height: `${Math.max(2, bucket[key] / max * 100)}%` }} /><span className="mt-1 truncate text-center text-[8px] text-white/35">{bucket.label}</span></div>)}{!trendBuckets.length && <span className="m-auto text-xs text-white/35">No confirmed sales in this period</span>}</div></div>;
          })}
        </div>
      </section>
      <div className="grid gap-3 xl:grid-cols-2">
        <section className={panel}><h2 className="mb-2 text-xs font-semibold">Top perfumes by units</h2><DataTable headers={["Product", "Units", "Change", "Item value"]}>{report?.productPerformance.slice(0, 8).map(row => <tr key={`${row.id}-${row.size}`} className="border-t border-white/[0.06]"><td className="px-3 py-2"><span>{row.name}</span><span className="ml-2 text-[9px] text-white/35">{row.size}</span></td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td><td className="px-3 py-2 text-[#d5c4ff]">{growthLabel(row.units, row.previousUnits)}</td><td className="px-3 py-2 tabular-nums">{money(row.itemValue)}</td></tr>)}</DataTable></section>
        <section className={panel}><h2 className="mb-2 text-xs font-semibold">Top perfumes by item value</h2><DataTable headers={["Product", "Item value", "Value change", "Units"]}>{report?.productPerformance.slice().sort((a, b) => b.itemValue - a.itemValue).slice(0, 8).map(row => <tr key={`${row.id}-${row.size}`} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.name}<span className="ml-1 text-[9px] text-white/35">{row.size}</span></td><td className="px-3 py-2 tabular-nums">{money(row.itemValue)}</td><td className="px-3 py-2 text-[#d5c4ff]">{growthDelta(row.itemValue, row.previousItemValue, money)}</td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td></tr>)}</DataTable></section>
      </div>
    </>}

    {tab === "products" && <>
      <section className={panel}><div className="mb-2 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-xs font-semibold">Product performance</h2><span className="text-[10px] text-white/40">Item value is before order-level discounts; gift lines excluded</span></div><DataTable headers={["Product", "Category", "Units", "Prior units", "Unit change", "Item value", "Value change", "Orders"]}>{report?.productPerformance.map(row => <tr key={`${row.id}-${row.size}`} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.name}{row.size && <span className="ml-1 text-white/40">· {row.size}</span>}</td><td className="px-3 py-2">{row.category}</td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td><td className="px-3 py-2 tabular-nums">{count(row.previousUnits)}</td><td className="px-3 py-2 text-[#d5c4ff]">{growthLabel(row.units, row.previousUnits)}</td><td className="px-3 py-2 tabular-nums">{money(row.itemValue)}</td><td className="px-3 py-2 text-[#d5c4ff]">{growthDelta(row.itemValue, row.previousItemValue, money)}</td><td className="px-3 py-2 tabular-nums">{count(row.orderCount)}</td></tr>)}</DataTable></section>
      <section className={panel}><h2 className="mb-2 text-xs font-semibold">Category performance</h2><DataTable headers={["Category", "Units", "Prior units", "Unit change", "Item value", "Orders"]}>{report?.categoryPerformance.map(row => <tr key={row.category} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.category}</td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td><td className="px-3 py-2 tabular-nums">{count(row.previousUnits)}</td><td className="px-3 py-2 text-[#d5c4ff]">{growthLabel(row.units, row.previousUnits)}</td><td className="px-3 py-2 tabular-nums">{money(row.itemValue)}</td><td className="px-3 py-2 tabular-nums">{count(row.orderCount)}</td></tr>)}</DataTable></section>
    </>}

    {tab === "customers" && <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Buyers", count(report?.customerMix.customers || 0)], ["New buyers", count(report?.customerMix.newCustomers || 0)], ["Returning buyers", count(report?.customerMix.returningCustomers || 0)], ["Returning sales", money(report?.customerMix.returningSales || 0)]].map(([label, value]) => <div key={label} className={panel}><p className="text-[9px] uppercase tracking-wide text-white/40">{label}</p><p className="mt-2 text-lg font-semibold tabular-nums">{loading ? "—" : value}</p></div>)}</div>
      <section className={panel}><h2 className="mb-3 text-xs font-semibold">First-time and repeat contribution</h2><DataTable headers={["Customer group", "Buyers", "Orders", "Sales", "Sales share"]}>{[["New buyers", report?.customerMix.newCustomers || 0, report?.customerMix.newCustomerOrderCount || 0, report?.customerMix.newCustomerSales || 0], ["Returning buyers", report?.customerMix.returningCustomers || 0, report?.customerMix.returningOrderCount || 0, report?.customerMix.returningSales || 0]].map(([label, buyers, ordersCount, sales]) => <tr key={String(label)} className="border-t border-white/[0.06]"><td className="px-3 py-2">{label}</td><td className="px-3 py-2 tabular-nums">{count(Number(buyers))}</td><td className="px-3 py-2 tabular-nums">{count(Number(ordersCount))}</td><td className="px-3 py-2 tabular-nums">{money(Number(sales))}</td><td className="px-3 py-2 tabular-nums">{report?.growth.netSales ? `${Math.round(Number(sales) / report.growth.netSales * 100)}%` : "—"}</td></tr>)}</DataTable></section>
      {report?.customerMix.historyTruncated && <p className="text-[10px] text-amber-200">Buyer history reached the record limit; returning-customer counts may be understated.</p>}
    </>}

    {tab === "channels" && <div className="grid gap-3 xl:grid-cols-2">
      <section className={panel}><h2 className="mb-2 text-xs font-semibold">Acquisition sources</h2><DataTable headers={["Source", "Orders", "Sales", "Units"]}>{report?.sourcePerformance.map(row => <tr key={row.label} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.label}</td><td className="px-3 py-2 tabular-nums">{count(row.orders)}</td><td className="px-3 py-2 tabular-nums">{money(row.sales)}</td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td></tr>)}</DataTable></section>
      <section className={panel}><h2 className="mb-2 text-xs font-semibold">Campaigns</h2><DataTable headers={["Campaign", "Orders", "Sales", "Units"]}>{report?.campaignPerformance.map(row => <tr key={row.label} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.label}</td><td className="px-3 py-2 tabular-nums">{count(row.orders)}</td><td className="px-3 py-2 tabular-nums">{money(row.sales)}</td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td></tr>)}</DataTable></section>
      <section className={`${panel} xl:col-span-2`}><h2 className="mb-2 text-xs font-semibold">Coupon performance</h2><DataTable headers={["Coupon", "Orders", "Sales", "Units", "Est. discount"]}>{report?.couponPerformance.map(row => <tr key={row.label} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.label}</td><td className="px-3 py-2 tabular-nums">{count(row.orders)}</td><td className="px-3 py-2 tabular-nums">{money(row.sales)}</td><td className="px-3 py-2 tabular-nums">{count(row.units)}</td><td className="px-3 py-2 tabular-nums">{money(row.discounts)}</td></tr>)}</DataTable></section>
    </div>}

    {tab === "payments" && <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {paymentCards.map(([label, value, hint]) => <div key={label} className={`${panel} ${label === "Payment exceptions" || label === "Unmatched webhooks" ? "border-amber-300/15" : ""}`}><p className="text-[9px] font-semibold uppercase tracking-[.13em] text-white/40">{label}</p><p className="mt-2 truncate text-lg font-semibold tabular-nums">{loading ? "—" : value}</p><p className="mt-1 text-[10px] text-white/35">{hint}</p></div>)}
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.15fr_.85fr]">
        <section className={panel}><div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-semibold">Daily order and collection totals</h2><span className="text-[10px] text-white/35">Order date · IST</span></div>
          <div className="flex h-52 min-w-0 items-end gap-1 overflow-x-auto border-b border-white/10 pb-2">{report?.daily.map((entry) => { const max = Math.max(1, ...report.daily.map(item => Math.max(item.orderValue, item.netCollected))); const height = Math.max(3, entry.orderValue / max * 100); return <div key={entry.day} className="group relative flex h-full min-w-7 flex-1 flex-col justify-end" title={`${entry.day} · ${money(entry.orderValue)} order value · ${money(entry.netCollected)} net collected · ${money(entry.refunds)} refunds`}><div className="relative w-full rounded-t bg-white/10" style={{ height: `${height}%` }}><div className="absolute inset-x-0 bottom-0 rounded-t bg-[#c9b3ff]/75" style={{ height: `${entry.orderValue ? Math.max(2, entry.netCollected / entry.orderValue * 100) : 0}%` }} /></div><span className="mt-1 truncate text-center text-[8px] text-white/35">{entry.day.slice(5)}</span></div>; })}{!report?.daily.length && <span className="m-auto text-xs text-white/35">No orders in this range</span>}</div>
          <div className="mt-2 flex gap-4 text-[10px] text-white/40"><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-white/15" />Order value</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#c9b3ff]/75" />Net collected</span></div>
        </section>

        <section className={panel}><h2 className="mb-3 text-xs font-semibold">Payment method</h2><DataTable headers={["Method", "Orders", "Order value", "Net collected", "Refunds"]}>{report?.methods.map((row) => <tr key={row.method} className="border-t border-white/[0.06]"><td className="max-w-[220px] px-3 py-2 text-white/75">{row.method}</td><td className="px-3 py-2 tabular-nums">{count(row.orders)}</td><td className="px-3 py-2 tabular-nums">{money(row.orderValue)}</td><td className="px-3 py-2 tabular-nums">{money(row.netCollected)}</td><td className="px-3 py-2 tabular-nums">{money(row.refunds)}</td></tr>)}</DataTable></section>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <section className={panel}><h2 className="mb-3 text-xs font-semibold">Order status</h2><DataTable headers={["Status", "Orders", "Order value"]}>{report?.statuses.map(row => <tr key={row.status} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.status.replaceAll("_", " ")}</td><td className="px-3 py-2 tabular-nums">{count(row.orders)}</td><td className="px-3 py-2 tabular-nums">{money(row.orderValue)}</td></tr>)}</DataTable></section>
        <section className={panel}><h2 className="mb-3 text-xs font-semibold">Razorpay reconciliation</h2><div className="grid grid-cols-2 gap-2">{[
          ["Payment events", count(summary?.paymentEvents || 0)], ["Refund events", count(summary?.refundEvents || 0)], ["Dispute events", count(summary?.disputeEvents || 0)], ["Webhook records", count(summary?.webhookCount || 0)], ["Gateway fees recorded", money(summary?.gatewayFeeRecorded || 0)], ["Gateway tax recorded", money(summary?.gatewayTaxRecorded || 0)], ["Payments with fee data", count(summary?.feePaymentsRecorded || 0)], ["Unmatched events", count(summary?.unmatchedWebhooks || 0)],
        ].map(([label, value]) => <div key={label} className="rounded-lg border border-white/[0.07] bg-black/10 p-3"><p className="text-[9px] uppercase tracking-wide text-white/40">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums">{value}</p></div>)}</div></section>
      </div>
      <section className={panel}><h2 className="mb-2 text-xs font-semibold">Daily ledger</h2><DataTable headers={["Date (IST)", "Orders", "Order value", "Net collected", "Refunds"]}>{report?.daily.slice().reverse().map(row => <tr key={row.day} className="border-t border-white/[0.06]"><td className="px-3 py-2">{row.day}</td><td className="px-3 py-2 tabular-nums">{count(row.orders)}</td><td className="px-3 py-2 tabular-nums">{money(row.orderValue)}</td><td className="px-3 py-2 tabular-nums">{money(row.netCollected)}</td><td className="px-3 py-2 tabular-nums">{money(row.refunds)}</td></tr>)}</DataTable></section>
    </>}

    {tab === "orders" && <section className={panel}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><label className="flex min-w-[210px] flex-1 items-center gap-2 rounded-lg border border-white/10 bg-black/15 px-3"><Search size={14} className="text-white/40" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Order, customer, email, phone, Razorpay ID" className="h-9 w-full bg-transparent text-xs outline-none placeholder:text-white/30" /></label><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="h-9 rounded-lg border border-white/10 bg-[#171719] px-2 text-xs"><option value="all">All statuses</option>{[...(report?.statuses.map(row => row.status) || [])].map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select><select value={paymentFilter} onChange={event => setPaymentFilter(event.target.value)} className="h-9 rounded-lg border border-white/10 bg-[#171719] px-2 text-xs"><option value="all">All payment types</option><option value="cod">COD</option><option value="prepaid">Prepaid / other</option></select><span className="text-[10px] text-white/40">{count(filteredOrders.length)} rows</span></div>
      <DataTable headers={["Order / Date", "Customer", "Status", "Payment", "Order total", "Captured", "External", "Refunded", "Net collected", "Balance", "Sync"]}>
        {filteredOrders.map(order => <FragmentRow key={order.id} order={order} expanded={expanded === order.id} onToggle={() => setExpanded(expanded === order.id ? null : order.id)} />)}
      </DataTable>
    </section>}

    {tab === "events" && <section className={panel}><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xs font-semibold">Razorpay webhook ledger</h2><span className="text-[10px] text-white/40">Received time · {count(report?.events.length || 0)} events</span></div><DataTable headers={["Received (IST)", "Event", "Order", "Status", "Amount", "Fee", "Tax", "Payment ID", "Refund ID", "Settlement UTR", "Dispute", "Refund speed", "Match"]}>{report?.events.map(event => <tr key={event.id} className="border-t border-white/[0.06]"><td className="whitespace-nowrap px-3 py-2">{date(event.receivedAt)}</td><td className="px-3 py-2 font-mono text-[10px]">{event.event}</td><td className="px-3 py-2">{event.orderNumber || event.localOrderId || "—"}</td><td className="px-3 py-2">{event.status || "—"}</td><td className="px-3 py-2 tabular-nums">{event.amount === null ? "—" : money(event.amount)}</td><td className="px-3 py-2 tabular-nums">{event.fee === null ? "—" : money(event.fee)}</td><td className="px-3 py-2 tabular-nums">{event.tax === null ? "—" : money(event.tax)}</td><td className="max-w-48 truncate px-3 py-2 font-mono text-[10px]" title={event.razorpayPaymentId || ""}>{event.razorpayPaymentId || "—"}</td><td className="max-w-48 truncate px-3 py-2 font-mono text-[10px]" title={event.razorpayRefundId || ""}>{event.razorpayRefundId || "—"}</td><td className="max-w-48 truncate px-3 py-2 font-mono text-[10px]" title={event.settlementUtr || event.razorpaySettlementId || ""}>{event.settlementUtr || event.razorpaySettlementId || "—"}</td><td className="max-w-36 truncate px-3 py-2" title={event.disputeReason || event.razorpayDisputeId || ""}>{event.disputeReason || event.razorpayDisputeId || "—"}</td><td className="px-3 py-2">{event.refundSpeed || "—"}</td><td className={`px-3 py-2 ${event.matched ? "text-emerald-300" : "text-amber-200"}`}>{event.matched ? "Matched" : "Unmatched"}</td></tr>)}</DataTable></section>}
  </div>;
}

function FragmentRow({ order, expanded, onToggle }: { order: FinanceOrder; expanded: boolean; onToggle: () => void }) {
  return <>
    <tr className="border-t border-white/[0.06] align-top hover:bg-white/[0.025]"><td className="px-3 py-2"><button type="button" onClick={onToggle} className="font-semibold text-[#d5c4ff] hover:underline">{order.orderNumber}</button><p className="mt-1 whitespace-nowrap text-[9px] text-white/40">{date(order.createdAt)}</p></td><td className="px-3 py-2"><span>{order.customer.name || "—"}</span><p className="text-[9px] text-white/40">{order.customer.phone || ""}</p><p className="text-[9px] text-white/40">{order.customer.email || ""}</p></td><td className="px-3 py-2">{order.status.replaceAll("_", " ")}</td><td className="max-w-40 px-3 py-2">{order.paymentMethod || "—"}<p className="mt-1 text-[9px] text-white/35">{order.checkoutChannel}</p></td><td className="px-3 py-2 tabular-nums">{money(order.total)}</td><td className="px-3 py-2 tabular-nums">{money(order.capturedOnline)}</td><td className="px-3 py-2 tabular-nums">{money(order.externalReceived)}</td><td className="px-3 py-2 tabular-nums">{money(order.refunded)}</td><td className="px-3 py-2 tabular-nums">{money(order.netCollected)}</td><td className="px-3 py-2 tabular-nums">{money(order.balance)}</td><td className="px-3 py-2">{order.paymentSyncStatus || "—"}</td></tr>
    {expanded && <tr className="border-t border-white/[0.06] bg-black/20"><td colSpan={11} className="p-3"><div className="grid gap-3 md:grid-cols-3"><div><p className="mb-1 text-[9px] uppercase text-white/40">Price breakdown</p><p className="text-[10px]">Subtotal {money(order.subtotal)} · Shipping {money(order.shippingFee)} · COD fee {money(order.codFee)}</p><p className="text-[10px]">Adjustment {money(order.manualAdjustment)} · Coupon {order.appliedCouponCode || "—"}</p>{order.adjustmentReason && <p className="mt-1 text-[10px] text-white/45">{order.adjustmentReason}</p>}</div><div><p className="mb-1 text-[9px] uppercase text-white/40">Payment references</p><p className="break-all text-[10px]">Razorpay order: {order.razorpayOrderId || "—"}</p><p className="break-all text-[10px]">Razorpay payment: {order.razorpayPaymentId || "—"}</p><p className="text-[10px]">Captured {date(order.capturedAt)}</p>{order.externalReceipt && <p className="mt-1 break-all text-[10px]">External: {order.externalReceipt.method} · {order.externalReceipt.reference} · {date(order.externalReceipt.recordedAt)}</p>}</div><div><p className="mb-1 text-[9px] uppercase text-white/40">Items & fulfillment</p>{order.cart.map((item, index) => <p key={`${item.id}-${index}`} className="text-[10px]">{item.isGift ? "Gift · " : ""}{item.name}{item.size ? ` · ${item.size}` : ""} × {item.quantity} · {money(item.price * item.quantity)}</p>)}<p className="mt-1 text-[10px]">{order.fulfillmentCarrier || "Carrier —"}{order.trackingNumber ? ` · ${order.trackingNumber}` : ""}</p><p className="text-[10px]">Delivered {date(order.deliveredAt)} · COD balance {order.cod ? money(order.balance) : "—"}{order.cod && order.delivered ? " (collection unverified)" : ""}</p></div></div></td></tr>}
  </>;
}
