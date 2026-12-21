// OpenNext generates this module before Wrangler bundles the Worker.
import handler from "./.open-next/worker.js";
import postgres from "postgres";
import { purgeLiveChat } from "./lib/purge-live-chat";
import { syncDeliveredOrders } from "./lib/tracking/delivery-sync";
import { deliverySyncStore } from "./lib/tracking/delivery-sync-store";
import { trackDelhiveryWaybill } from "./lib/tracking/delhivery";
import { trackShiprocketAwb } from "./lib/tracking/shiprocket";

const worker = {
  fetch: handler.fetch,
  async scheduled(event, env) {
    const client = postgres(env.HYPERDRIVE.connectionString, { max: 1, fetch_types: false, connect_timeout: 5 });
    try {
      if (event.cron === "45 * * * *") {
        const headers = new Headers({ "user-agent": "vercel-cron/order-reviews" });
        if (env.CRON_SECRET) headers.set("authorization", `Bearer ${env.CRON_SECRET}`);
        const response = await handler.fetch(new Request("https://www.humefragrance.com/api/cron/order-reviews", { headers }), env);
        if (!response.ok) throw new Error(`Order review reminder cron returned HTTP ${response.status}`);
        console.info("Order review reminders", await response.json());
      } else if (event.cron === "30 3 * * *") {
        const report = await syncDeliveredOrders(deliverySyncStore(client), (carrier, awb) =>
          carrier === "delhivery" ? trackDelhiveryWaybill(awb) : trackShiprocketAwb(awb));
        console.info("Daily delivery sync", report);
        if (report.incomplete || report.errors) throw new Error("Delivery sync needs review; see aggregate report");
      } else {
        console.info("Live chat retention", await purgeLiveChat(client));
      }
    } finally {
      await client.end({ timeout: 5 });
    }
  },
};

export default worker;
