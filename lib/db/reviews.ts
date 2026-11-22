import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import type { HomeReview } from "@/lib/reviews";

export const getHomeReviews = unstable_cache(async (): Promise<HomeReview[]> => {
  const rows = await db.select({
    id: reviews.id,
    author: reviews.author,
    avatarUrl: reviews.avatarUrl,
    images: reviews.images,
    rating: reviews.rating,
    content: reviews.content,
    productId: products.id,
    productName: products.name,
    inspiration: products.inspiration,
    inspirationBrand: products.inspirationBrand,
  }).from(reviews)
    .leftJoin(products, eq(reviews.productId, products.id))
    .where(and(
      or(isNull(reviews.productId), eq(products.visibility, "public")),
      sql`lower(trim(coalesce(${reviews.reviewerLanguage}, ''))) not in ('question', 'response')`,
      sql`lower(trim(${reviews.title})) not in ('question', 'response')`,
      sql`lower(trim(${reviews.title})) not like 'response:%'`,
    ))
    .orderBy(
      desc(sql`case when nullif(trim(coalesce(${reviews.avatarUrl}, '')), '') is not null or exists (select 1 from jsonb_array_elements_text(${reviews.images}) as photo(url) where nullif(trim(photo.url), '') is not null) then 1 else 0 end`),
      desc(reviews.createdAt), desc(reviews.id),
    )
    .limit(8);
  return rows.map(row => ({ ...row, rating: Number(row.rating) }));
}, ["homepage:photo-first-reviews:v4"], { tags: ["products"], revalidate: 21600 });

export function revalidateReviewPages(productId?: string | null) {
  // Expire immediately so a redirect to the home page sees the saved review.
  revalidateTag("products", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/admin/reviews");
  if (productId) {
    revalidatePath(`/product/${productId}`, "page");
    // Product pages use SEO slugs as well as IDs.
    revalidatePath("/product/[id]", "page");
  }
}
