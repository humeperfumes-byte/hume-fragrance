import type { Metadata } from "next";
import { Suspense } from "react";
import OrderReviewExperience from "@/components/OrderReviewExperience";

export const metadata: Metadata = {
  title: "HUME Review Flow Preview",
  robots: { index: false, follow: false },
};

export default function ReviewPreviewPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#f3efe7] p-10">Preparing preview…</main>}><OrderReviewExperience preview /></Suspense>;
}
