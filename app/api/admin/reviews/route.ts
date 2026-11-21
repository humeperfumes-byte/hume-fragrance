import { randomUUID } from "crypto";
import { and, desc, eq, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
import { adminReviewSchema } from "@/lib/reviews";
import { revalidateReviewPages } from "@/lib/db/reviews";

export const dynamic = "force-dynamic";

const responseSchema = z.object({
  questionId: z.string().min(1).max(255),
  content: z.string().trim().min(2).max(1200),
  author: z.string().trim().min(2).max(80).default("HUME Admin"),
});

function isQuestion(row: Pick<typeof reviews.$inferSelect, "title" | "reviewerLanguage">) {
  return row.reviewerLanguage === "question" || row.title.toLowerCase() === "question";
}

function responseTitle(questionId: string) {
  return `Response:${questionId}`;
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminToken(request);
  if (unauthorized) return unauthorized;

  try {
    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        author: reviews.author,
        avatarUrl: reviews.avatarUrl,
        reviewerCity: reviews.reviewerCity,
        reviewerLanguage: reviews.reviewerLanguage,
        rating: reviews.rating,
        date: reviews.date,
        title: reviews.title,
        content: reviews.content,
        images: reviews.images,
        verified: reviews.verified,
        createdAt: reviews.createdAt,
        productName: products.name,
        productInspiration: products.inspiration,
        productInspirationBrand: products.inspirationBrand,
      })
      .from(reviews)
      .leftJoin(products, eq(reviews.productId, products.id))
      .orderBy(desc(reviews.createdAt))
      .limit(1000);

    return NextResponse.json({
      reviews: rows.map((row) => ({
        ...row,
        rating: Number.parseFloat(row.rating),
        createdAt: row.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Admin reviews fetch error:", error);
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = requireAdminToken(request);
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    if (body?.action === "createReview") {
      const data = adminReviewSchema.parse(body);
      const [product] = await db.select({
        id: products.id, name: products.name, inspiration: products.inspiration,
        inspirationBrand: products.inspirationBrand,
      }).from(products).where(eq(products.id, data.productId)).limit(1);
      if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
      const [created] = await db.insert(reviews).values({
        id: `review-${randomUUID()}`,
        productId: product.id,
        author: data.author,
        reviewerCity: data.reviewerCity || null,
        reviewerLanguage: "review",
        rating: String(data.rating),
        date: data.date,
        title: data.title,
        content: data.content,
        verified: data.verified,
      }).returning();
      await revalidateReviewPages(product.id);
      return NextResponse.json({ review: {
        ...created, rating: Number(created.rating), createdAt: created.createdAt.toISOString(),
        productName: product.name, productInspiration: product.inspiration,
        productInspirationBrand: product.inspirationBrand,
      } }, { status: 201 });
    }
    const data = responseSchema.parse(body);
    const [question] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, data.questionId))
      .limit(1);

    if (!question || !isQuestion(question)) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const today = new Date().toISOString().slice(0, 10);
    const [created] = await db
      .insert(reviews)
      .values({
        id: `admin-response-${randomUUID()}`,
        productId: question.productId,
        author: data.author,
        reviewerLanguage: "response",
        rating: "5",
        date: today,
        title: responseTitle(question.id),
        content: data.content,
        verified: true,
      })
      .returning();

    await revalidateReviewPages(question.productId);

    return NextResponse.json(
      { review: { ...created, rating: Number.parseFloat(created.rating), createdAt: created.createdAt.toISOString() } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Admin review response create error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message || "Invalid review details" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to save review or response" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const unauthorized = requireAdminToken(request);
  if (unauthorized) return unauthorized;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Review id is required" }, { status: 400 });
  }

  try {
    const [row] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1);
    if (!row) return NextResponse.json({ ok: true });

    if (isQuestion(row)) {
      await db
        .delete(reviews)
        .where(
          and(
            eq(reviews.reviewerLanguage, "response"),
            or(eq(reviews.title, responseTitle(id)), eq(reviews.title, `Response:${id}`)),
          ),
        );
    }

    await db.delete(reviews).where(eq(reviews.id, id));

    await revalidateReviewPages(row.productId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin review delete error:", error);
    return NextResponse.json({ error: "Failed to delete review" }, { status: 500 });
  }
}
