import type { Metadata } from "next";
import Header from "@/components/Header";
import ScentQuiz from "@/components/ScentQuiz";
import { getAllPublicProducts } from "@/lib/db/products";

export const metadata: Metadata = {
  title: "Find Your Perfume - Discover Your Scent",
  description:
    "Choose the photographs, scent families and occasions that suit you. Find your HUME Extrait de Parfum in a few visual steps.",
};

export const revalidate = 300;

export default async function ScentQuizPage() {
  const perfumes = await getAllPublicProducts();

  return (
    <main className="h-dvh overflow-hidden bg-background">
      <Header compact />
      <ScentQuiz perfumes={perfumes} />
    </main>
  );
}
