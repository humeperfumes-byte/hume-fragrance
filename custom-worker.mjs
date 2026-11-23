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
      if (event.cron === "30 3 * * *") {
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
