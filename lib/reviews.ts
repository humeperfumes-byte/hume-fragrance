import { z } from "zod";

export function uniqueHomeReviews<T extends { author: string; content: string }>(reviews: T[], limit = 30): T[] {
  const seen = new Set<string>();
  return reviews.filter(review => {
    const key = JSON.stringify([review.author.trim().toLocaleLowerCase(), review.content.trim().replace(/\s+/g, " ").toLocaleLowerCase()]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, limit);
}

export function isRatingReview(review: { title?: string | null; reviewerLanguage?: string | null }) {
  const kind = review.reviewerLanguage?.trim().toLowerCase();
  const title = review.title?.trim().toLowerCase();
  return kind !== "question" && kind !== "response" && title !== "question" &&
    title !== "response" && !title?.startsWith("response:");
}

export const adminReviewSchema = z.object({
  action: z.literal("createReview"),
  productId: z.string().trim().min(1).max(255),
  author: z.string().trim().min(2).max(80),
  reviewerCity: z.string().trim().max(255).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  content: z.string().trim().min(5).max(1200),
  date: z.string().date(),
  verified: z.boolean().default(false),
}).refine(isRatingReview, { message: "Use a review title rather than Question or Response", path: ["title"] });

export const generalReviewSchema = z.object({
  productId: z.null().optional(),
  author: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(5).max(1200),
  images: z.array(z.string().min(1).max(2048)).max(5).default([]),
});

export type HomeReview = {
  id: string;
  author: string;
  avatarUrl: string | null;
  images: string[];
  rating: number;
  content: string;
  productId: string | null;
  productName: string | null;
  inspiration: string | null;
  inspirationBrand: string | null;
};
