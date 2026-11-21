import PerfumeSlider from "@/components/PerfumeSlider";
import type { HomepagePerfumeCardData } from "@/types/homepage";

export default function HumeSpecialSection({ perfumes }: { perfumes: HomepagePerfumeCardData[] }) {
  return (
    <PerfumeSlider
      perfumes={perfumes.filter(perfume => perfume.badges?.humeSpecial).slice(0, 5)}
      title="HUME Special"
      id="home-hume-special"
      href="/hume-special"
    />
  );
}
