import { asc, desc, eq } from "drizzle-orm";
import { HelpCircle, MessageSquareText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { ReviewsPanel, type AdminReviewRow } from "./ReviewsPanel";
import type { ReviewProductOption } from "./AddReviewForm";

export const dynamic = "force-dynamic";

async function getAdminReviews(): Promise<AdminReviewRow[]> {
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

  return rows.map((row) => ({
    ...row,
    rating: Number.parseFloat(row.rating),
    createdAt: row.createdAt.toISOString(),
  }));
}

export default async function AdminReviewsPage() {
  let initialReviews: AdminReviewRow[] = [];
  let productOptions: ReviewProductOption[] = [];
  let dbError = false;

  try {
    [initialReviews, productOptions] = await Promise.all([
      getAdminReviews(),
      db.select({ id: products.id, name: products.name, visibility: products.visibility }).from(products).orderBy(asc(products.name)),
    ]);
  } catch (error) {
    console.error("Admin reviews page DB error:", error);
    dbError = true;
  }

  if (dbError) {
    return (
      <div className="admin-page-layout mx-auto max-w-7xl space-y-6">
        <div className="admin-page-intro-copy">
          <h1 className="text-2xl font-semibold text-white">Reviews</h1>
        </div>
        <div className="rounded-2xl border border-dashed border-amber-500/30 bg-amber-500/[0.04] p-12 text-center">
          <div className="mx-auto max-w-md space-y-4">
            <h3 className="text-lg font-medium text-amber-300">Database Sync Required</h3>
            <p className="text-sm text-white/50">
              The reviews table could not be loaded. Check the database connection and schema, then refresh this page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page-layout mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="admin-page-intro-copy">
          <Badge className="mb-3 border-sky-400/20 bg-sky-400/10 text-sky-100 hover:bg-sky-400/10">
            <MessageSquareText className="mr-1 h-3.5 w-3.5" />
            Reviews desk
          </Badge>
          <h1 className="text-2xl font-semibold text-white">Reviews & Questions</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/45">
            Manage product reviews, customer questions, and public responses from one place.
          </p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-5 py-4 text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">Customer posts</p>
          <p className="mt-1 flex items-center justify-end gap-2 text-2xl font-semibold text-white">
            <HelpCircle className="h-5 w-5 text-white/35" />
            {initialReviews.length}
          </p>
        </div>
      </div>

      <ReviewsPanel initialReviews={initialReviews} products={productOptions} />
    </div>
  );
}
