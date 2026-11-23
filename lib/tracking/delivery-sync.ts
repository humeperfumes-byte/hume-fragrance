import type { TrackingResult } from "./carriers";
import { cleanTrackingNumber } from "./carriers";
export type DeliveryOrder = { id: string; status: string; carrier: string; awb: string; updatedAt: string };
export type DeliverySyncStore = {
  list: (after: string, limit: number) => Promise<DeliveryOrder[]>;
  markDelivered: (order: DeliveryOrder, checkedAt: Date) => Promise<boolean>;
};
export type DeliveryTracker = (carrier: "delhivery" | "shiprocket", awb: string) => Promise<TrackingResult>;
export function confirmsDelivery(order: DeliveryOrder, result: TrackingResult) {
  return ["packed", "shipped"].includes(order.status) && ["delhivery", "shiprocket"].includes(order.carrier) &&
    Boolean(order.awb.trim()) && result.source === "api" && result.deliveryConfirmed === true && result.status === "delivered" &&
    result.carrier === order.carrier && cleanTrackingNumber(result.trackingNumber) === cleanTrackingNumber(order.awb);
}
export async function syncDeliveredOrders(store: DeliverySyncStore, track: DeliveryTracker, budgetMs = 780000) {
  const report = { checked: 0, delivered: 0, unchanged: 0, errors: 0, superseded: 0, incomplete: false };
  const deadline = Date.now() + budgetMs;
  let cursor = "";
  while (Date.now() < deadline) {
    const page = await store.list(cursor, 100);
    if (!page.length) return report;
    for (let offset = 0; offset < page.length; offset += 4) {
      if (Date.now() >= deadline) return { ...report, incomplete: true };
      await Promise.all(page.slice(offset, offset + 4).map(async order => {
        if (!["packed", "shipped"].includes(order.status) || !["delhivery", "shiprocket"].includes(order.carrier) || !order.awb.trim()) return;
        report.checked++;
        try {
          const result = await track(order.carrier as "delhivery" | "shiprocket", order.awb);
          if (result.status === "needs_setup" || result.status === "exception") { report.errors++; return; }
          if (!confirmsDelivery(order, result)) { report.unchanged++; return; }
          if (await store.markDelivered(order, new Date())) report.delivered++;
          else report.superseded++;
        } catch { report.errors++; }
      }));
    }
    cursor = page[page.length - 1].id;
  }
  return { ...report, incomplete: true };
}
