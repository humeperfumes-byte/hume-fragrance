import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
import { createOrderReviewToken } from "@/lib/order-review-link";
import { SITE_URL } from "@/lib/site";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = requireAdminToken(request);
  if (unauthorized) return unauthorized;
  try {
    const { id } = await params;
    const [order] = await db.select({ id: orders.id, orderNumber: orders.orderNumber, fullName: orders.fullName, phone: orders.phone }).from(orders).where(eq(orders.id, id)).limit(1);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const token = createOrderReviewToken(order.id);
    return NextResponse.json({
      order,
      reviewUrl: `${SITE_URL}/review-order?token=${encodeURIComponent(token)}`,
    });
  } catch (error) {
    console.error("Could not create order review link:", error);
    return NextResponse.json({ error: "Could not prepare the review message." }, { status: 500 });
  }
}
