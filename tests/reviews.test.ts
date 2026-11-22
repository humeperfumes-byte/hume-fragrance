import test from "node:test";
import assert from "node:assert/strict";
import { adminReviewSchema, generalReviewSchema, isRatingReview, uniqueHomeReviews } from "../lib/reviews";

test("homepage keeps 30 unique reviews in photo-priority order", () => {
  const first = { author: "Aakarsh", content: "Lovely perfume", photo: true };
  const remaining = Array.from({ length: 35 }, (_, index) => ({ author: `Customer ${index}`, content: `Review ${index}`, photo: false }));
  const selected = uniqueHomeReviews([first, { ...first, author: " AAKARSH ", content: " Lovely   perfume " }, ...remaining]);
  assert.equal(selected.length, 30);
  assert.equal(selected[0], first);
  assert.equal(new Set(selected.map(review => review.content)).size, 30);
  assert.deepEqual(uniqueHomeReviews([]), []);
});

const review = {
  action: "createReview", productId: "test-scent", author: "Customer Name",
  rating: 4, date: "2026-11-20", title: "Lovely fragrance", content: "A warm scent with a soft dry down.",
};

test("general reviews accept no fragrance and short feedback without assuming a product", () => {
  const feedback = { author: "Lakshmi", rating: 5, content: "amazing fragrances" };
  assert.equal(generalReviewSchema.safeParse(feedback).success, true);
  assert.equal(generalReviewSchema.safeParse({ ...feedback, productId: null }).success, true);
  assert.equal(generalReviewSchema.safeParse({ ...feedback, productId: "some-fragrance" }).success, false);
  assert.equal(generalReviewSchema.safeParse({ ...feedback, content: " " }).success, false);
  assert.equal(generalReviewSchema.safeParse({ ...feedback, rating: 6 }).success, false);
  assert.equal("verified" in generalReviewSchema.parse({ ...feedback, verified: true }), false);
  assert.deepEqual(generalReviewSchema.parse(feedback).images, []);
});

test("reviews exclude questions and responses, including legacy titles", () => {
  for (const row of [
    { reviewerLanguage: "question" }, { reviewerLanguage: " RESPONSE " },
    { title: "Question" }, { title: "response" }, { title: " Response:review-123 " },
  ]) assert.equal(isRatingReview(row), false);
  assert.equal(isRatingReview({ title: "Great fragrance" }), true);
  assert.equal(isRatingReview({}), true);
});

test("admin reviews validate content, product, dates and integer star ratings", () => {
  assert.equal(adminReviewSchema.parse(review).verified, false);
  assert.equal(adminReviewSchema.parse({ ...review, verified: true }).verified, true);
  for (const override of [
    { productId: " " }, { author: " " }, { title: "  " }, { content: " no " },
    { rating: 0 }, { rating: 6 }, { rating: 4.5 }, { rating: "5" },
    { date: "2026-02-30" }, { date: "invalid" }, { title: "Question" },
    { title: "Response:review-123" }, { verified: "true" },
  ]) assert.equal(adminReviewSchema.safeParse({ ...review, ...override }).success, false);
  assert.equal(adminReviewSchema.parse({ ...review, author: "  Customer Name  " }).author, "Customer Name");
});
