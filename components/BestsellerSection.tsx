import PerfumeSlider from "@/components/PerfumeSlider";
import type { HomepagePerfumeCardData } from "@/types/homepage";

export default function BestsellerSection({ perfumes }: { perfumes: HomepagePerfumeCardData[] }) {
  return (
    <PerfumeSlider
      perfumes={perfumes.filter(perfume => perfume.badges?.bestSeller).slice(0, 5)}
      title="Best Seller"
      id="home-bestsellers"
      href="/shop"
    />
  );
}
