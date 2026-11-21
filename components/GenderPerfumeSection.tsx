import PerfumeSlider from "@/components/PerfumeSlider";
import type { HomepagePerfumeCardData } from "@/types/homepage";

export default function GenderPerfumeSection({
  perfumes,
  gender,
}: {
  perfumes: HomepagePerfumeCardData[];
  gender: "Men" | "Women";
}) {
  const products = perfumes.filter(
    product => product.gender === gender && !product.badges?.soldOut && !product.badges?.comingSoon,
  );
  return (
    <PerfumeSlider
      perfumes={products}
      title={`Perfumes for ${gender}`}
      id={`home-perfumes-for-${gender.toLowerCase()}`}
      href={`/shop?filter=gender&value=${gender}`}
    />
  );
}
