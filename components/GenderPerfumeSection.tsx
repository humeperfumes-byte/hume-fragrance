import PerfumeSlider from "@/components/PerfumeSlider";
import type { HomepagePerfumeCardData } from "@/types/homepage";

export default function GenderPerfumeSection({
  perfumes,
  gender,
}: {
  perfumes: HomepagePerfumeCardData[];
  gender: "Men" | "Women";
}) {
  const availablePerfumes = perfumes.filter(
    product => !product.badges?.soldOut && !product.badges?.comingSoon,
  );
  const products = [
    ...availablePerfumes.filter(product => product.gender === gender),
    ...availablePerfumes.filter(product => product.gender === "Unisex"),
  ];
  return (
    <PerfumeSlider
      perfumes={products}
      title={`Perfumes for ${gender}`}
      id={`home-perfumes-for-${gender.toLowerCase()}`}
      href={`/shop?filter=gender&value=${gender},Unisex`}
    />
  );
}
