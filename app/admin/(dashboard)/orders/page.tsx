import OrderProductFilter from "@/components/admin/OrderProductFilter";
import { db } from "@/db";
import { orders, products, razorpayWebhookEvents, type Order, type Product } from "@/db/schema";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { OrdersTable } from "./OrdersTable";
import { collectExcludedSessionIds, filterExcludedAdminRows } from "@/lib/admin-data-filters";
import { parseAdminTimeWindow } from "@/lib/admin-time-window";
import { parseAdminMarket, isIndiaCheckoutSignal } from "@/lib/admin-market";
import { PackageCheck } from "lucide-react";
import { ManualOrderCreator } from "@/components/admin/ManualOrderCreator";

import { CustomerWorkspace } from "@/components/admin/CustomerWorkspace";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

type AdminPageProps = {
  searchParams?: Promise<{ hours?: string; market?: string; from?: string; to?: string; product?: string; orderId?: string }>;
};

export default async function OrdersPage({ searchParams }: AdminPageProps) {
  const params = await searchParams;
  const timeWindow = parseAdminTimeWindow(params?.hours, params?.from, params?.to);
  let allOrders: Order[] = [];
  let requestedOrder: Order | undefined;
  let productOptions: Product[] = [];
  let tableExists = true;
  const capturedAmounts: Record<string, number> = {};

  try {
    const orderWindow = timeWindow.isCustom
      ? and(gte(orders.createdAt, timeWindow.since), lte(orders.createdAt, timeWindow.until))
      : sql`${orders.createdAt} >= (now() - (${timeWindow.hours} * interval '1 hour'))::timestamp
          and ${orders.createdAt} <= now()::timestamp`;
    allOrders = await db
      .select()
      .from(orders)
      .where(and(orderWindow, params?.product ? sql`exists (select 1 from jsonb_array_elements(${orders.cartSnapshot}) as item where coalesce(item->>'isGift','false') <> 'true' and (item->>'id' = ${params.product} or (${params.product} = 'hume-discovery-set' and (item->>'id' = 'hume-discovery-set' or item->>'id' like 'discovery-set-%'))))` : undefined))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(200);
    const excludedSessions = collectExcludedSessionIds(allOrders);
    allOrders = filterExcludedAdminRows(allOrders, excludedSessions);
    if (params?.orderId) {
      const rows = await db.select().from(orders).where(eq(orders.id, params.orderId)).limit(1);
      [requestedOrder] = filterExcludedAdminRows(rows, excludedSessions);
    }

    const market = parseAdminMarket(params?.market);
    if (market === "india") {
      allOrders = allOrders.filter(isIndiaCheckoutSignal);
    } else if (market === "out_of_india") {
      allOrders = allOrders.filter((row) => !isIndiaCheckoutSignal(row));
    }
  } catch (error) {
    console.error("Orders table might be missing:", error);
    tableExists = false;
  }

  try {
    productOptions = await db.select().from(products).orderBy(asc(products.name));
  } catch (error) {
    console.error("Unable to load product replacement options:", error);
  }

  const paymentOrderIds = allOrders.map(order => order.id);
  if (requestedOrder && !paymentOrderIds.includes(requestedOrder.id)) paymentOrderIds.push(requestedOrder.id);
  const emailFailures: Record<string, string[]> = {};
  let emailStatusUnavailable = false;
  if (paymentOrderIds.length) {
    try {
      const failures = await db.execute<{ id: string; kind: string }>(sql`
        select o.id, e.message_type as kind
        from orders o join email_events e
          on e.related_type = 'order' and e.to_email = lower(trim(o.email))
          and ((e.message_type = 'order_confirmation' and e.related_id = o.order_number)
            or (e.message_type = 'shipping_update' and e.related_id = o.order_number || ':' || o.tracking_number))
        where o.id in (${sql.join(paymentOrderIds.map(id => sql`${id}`), sql`, `)})
        group by o.id, e.message_type
        having bool_or(e.status = 'failed') and not bool_or(e.status = 'sent')
      `);
      for (const { id, kind } of failures) (emailFailures[id] ??= []).push(kind);
    } catch (error) {
      emailStatusUnavailable = true;
      console.error("Unable to load order email failures:", error);
    }
    try {
      const captured = await db.select({ localOrderId: razorpayWebhookEvents.localOrderId, amount: sql<string>`max(${razorpayWebhookEvents.amount})` }).from(razorpayWebhookEvents)
        .where(and(inArray(razorpayWebhookEvents.localOrderId, paymentOrderIds), sql`lower(coalesce(${razorpayWebhookEvents.status}, '')) in ('captured','authorized','paid')`))
        .groupBy(razorpayWebhookEvents.localOrderId);
      captured.forEach((row) => { if (row.localOrderId) capturedAmounts[row.localOrderId] = Number(row.amount || 0) / 100; });
    } catch (error) { console.error("Unable to load captured payment totals:", error); }
  }

  // OrdersTable keeps local state for inline edits. Remount it whenever the
  // server result changes so client navigation cannot retain an older empty
  // snapshot after fresh orders arrive.
  const ordersVersion = allOrders
    .map((order) => `${order.id}:${order.updatedAt.getTime()}`)
    .join("|");

  return (
    <div className="admin-page-layout mx-auto max-w-7xl space-y-6 md:space-y-4">
      <div className="admin-page-intro-copy flex flex-col justify-between gap-5 md:flex-row md:items-center md:gap-3">
        <div className="flex items-center gap-4 md:gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#c5a9ff]/25 bg-[#c5a9ff]/10 shadow-[inset_0_1px_rgba(255,255,255,.08)] md:h-10 md:w-10 md:rounded-xl">
            <PackageCheck className="h-5 w-5 text-[#d5c1ff] md:h-4 md:w-4" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9b0ff]/65">Sales operations</p>
            <h1 className="mt-1 text-2xl font-semibold text-white md:text-xl">Order Management</h1>
          <p className="mt-1 text-sm text-white/45 md:text-xs">
            Master list of all checkout attempts and successful purchases.
          </p>
          <p className="mt-1 text-xs text-white/35 md:text-[11px]">Showing orders from {timeWindow.label.toLowerCase()}.</p>
          </div>
        </div>
      </div>

      {tableExists && <OrderProductFilter products={productOptions} />}
      {tableExists && <CustomerWorkspace products={productOptions} />}
      {emailStatusUnavailable && <p role="alert">Email status unavailable. Refresh to retry.</p>}
      {tableExists && params?.orderId && !requestedOrder && <p role="alert">Order unavailable.</p>}
      {tableExists && <ManualOrderCreator products={productOptions} />}
      {!tableExists ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-sm">
          <div className="max-w-md mx-auto space-y-4">
            <h3 className="text-lg font-medium">Database Sync Required</h3>
            <p className="text-sm text-muted-foreground">
              The new Orders table has not been created in your database yet.
              Please run the migration or use the Neon console to add the table.
            </p>
          </div>
        </div>
      ) : (
        <OrdersTable key={`${ordersVersion}:${requestedOrder?.id || ""}`} requestedOrder={requestedOrder} initialOrders={allOrders} productOptions={productOptions} capturedAmounts={capturedAmounts} emailFailures={emailFailures} />
      )}
    </div>
  );
}
