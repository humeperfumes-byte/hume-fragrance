"use client";

import ReviewComposer from "@/components/ReviewComposer";

export default function HomeReviewForm({ products }: { products: { id: string; name: string; inspiration: string; image: string }[] }) {
  return <div className="mb-5 mt-4 md:mb-8"><ReviewComposer products={products} /></div>;
}
