import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders, products, reviews } from "@/db/schema";
import { readOrderReviewToken } from "@/lib/order-review-link";
import { revalidateReviewPages } from "@/lib/db/reviews";

function tokenOrderId(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  return readOrderReviewToken(token);
}

export async function GET(request: NextRequest) {
  try {
    const orderId = tokenOrderId(request);
    if (!orderId) return NextResponse.json({ error: "This review link is invalid or expired." }, { status: 401 });
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const ids = [...new Set(order.cartSnapshot.filter(item => !item.isGift).map(item => item.id))];
    const catalog = ids.length ? await db.select({ id: products.id, name: products.name, images: products.images }).from(products).where(inArray(products.id, ids)) : [];
    const catalogById = new Map(catalog.map(item => [item.id, item.name]));
    const catalogDetails = new Map(catalog.map(item => [item.id, item]));
    const items = order.cartSnapshot.filter(item => !item.isGift).map(item => ({ id: item.id, name: catalogById.get(item.id) || item.name, quantity: item.quantity, image: catalogDetails.get(item.id)?.images?.[0] || item.image || null }));
    const saved = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.id, `order-review-${order.id}`)).limit(1);
    return NextResponse.json({ orderNumber: order.orderNumber, customerName: order.fullName, items, submitted: saved.length > 0 });
  } catch (error) {
    console.error("Failed to load order review:", error);
    return NextResponse.json({ error: "Could not load this review. Please try again." }, { status: 500 });
  }
}

const schema = z.object({
  overallRating: z.number().int().min(1).max(5),
  overallContent: z.string().trim().min(5).max(1200),
  items: z.array(z.object({ id: z.string().min(1), rating: z.number().int().min(1).max(5), content: z.string().trim().min(5).max(1000) })).max(30),
});

export async function POST(request: NextRequest) {
  try {
    const orderId = tokenOrderId(request);
    if (!orderId) return NextResponse.json({ error: "This review link is invalid or expired." }, { status: 401 });
    const input = schema.parse(await request.json());
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const ordered = order.cartSnapshot.filter(item => !item.isGift);
    const allowed = new Set(ordered.map(item => item.id));
    if (input.items.some(item => !allowed.has(item.id))) return NextResponse.json({ error: "A reviewed item was not part of this order." }, { status: 400 });
    const validProducts = allowed.size
      ? await db.select({ id: products.id }).from(products).where(inArray(products.id, [...allowed]))
      : [];
    const validProductIds = new Set(validProducts.map(item => item.id));
    const author = order.fullName?.trim() || "HUME customer";
    const date = new Date().toISOString().slice(0, 10);
    await db.insert(reviews).values({
      id: `order-review-${order.id}`, productId: null, author, reviewerLanguage: "review",
      rating: String(input.overallRating), date, title: `${input.overallRating}/5 HUME purchase review`,
      content: input.overallContent, images: [], verified: true,
    }).onConflictDoNothing();
    for (const item of input.items) {
      if (!validProductIds.has(item.id)) continue;
      await db.insert(reviews).values({
        id: `order-product-review-${order.id}-${item.id}`, productId: item.id, author,
        reviewerLanguage: "review", rating: String(item.rating), date,
        title: `${item.rating}/5 verified order review`,
        content: item.content, images: [], verified: true,
      }).onConflictDoNothing();
    }
    revalidateReviewPages();
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Review details are invalid." }, { status: 400 });
    console.error("Failed to save order review:", error);
    return NextResponse.json({ error: "Your review could not be saved. Please try again." }, { status: 500 });
  }
}
