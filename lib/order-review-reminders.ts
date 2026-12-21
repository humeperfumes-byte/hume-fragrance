import { and, lte, or, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { sendOrderReviewEmail } from "@/lib/email/send-order-review";

export async function sendDueOrderReviewEmails(now = new Date()) {
  const dueBefore = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const dueOrders = await db.select().from(orders).where(and(
    inArray(orders.status, ["delivered", "complete"]),
    lte(sql<Date>`coalesce(${orders.deliveredAt}, ${orders.updatedAt})`, dueBefore),
    sql`nullif(trim(coalesce(${orders.email}, '')), '') is not null`,
  )).limit(100);
  const results = await Promise.all(dueOrders.map(async order => ({
    orderId: order.id,
    status: await sendOrderReviewEmail(order),
  })));
  return { examined: dueOrders.length, results };
}
