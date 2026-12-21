import type { Metadata } from "next";
import { Suspense } from "react";
import OrderReviewExperience from "@/components/OrderReviewExperience";

export const metadata: Metadata = {
  title: "Your HUME Review",
  robots: { index: false, follow: false },
};

export default function ReviewOrderPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#f3efe7] p-10 text-sm">Preparing your review…</main>}><OrderReviewExperience /></Suspense>;
}
