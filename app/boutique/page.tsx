import type { Metadata } from "next";
import BoutiquePrototype from "@/components/boutique/BoutiquePrototype";

export const metadata: Metadata = {
  title: "HUME Fragrance · Virtual Boutique Prototype",
  description: "Explore the HUME Fragrance virtual boutique, with illuminated ivory displays and seven scent families.",
  robots: { index: false, follow: false },
};

export default function BoutiquePage() {
  return <BoutiquePrototype />;
}
