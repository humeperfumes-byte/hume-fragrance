import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { generalReviewSchema } from "@/lib/reviews";
import { revalidateReviewPages } from "@/lib/db/reviews";

export async function POST(request: NextRequest) {
  try {
    const data = generalReviewSchema.parse(await request.json());
    const [created] = await db.insert(reviews).values({
      id: `review-${crypto.randomUUID()}`,
      productId: null,
      author: data.author,
      reviewerLanguage: "review",
      rating: String(data.rating),
      date: new Date().toISOString().slice(0, 10),
      title: `${data.rating}/5 HUME review`,
      content: data.content,
      images: data.images,
      verified: false,
    }).returning();
    revalidateReviewPages();
    return NextResponse.json({ ...created, rating: Number(created.rating) }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation error", details: error.errors }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid review details" }, { status: 400 });
    }
    console.error("Error creating general review:", error);
    return NextResponse.json({ error: "Your review could not be posted. Please try again." }, { status: 500 });
  }
}
