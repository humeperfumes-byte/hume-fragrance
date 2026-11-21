import PerfumeCard from "@/components/PerfumeCard";
import HomeProductSlider from "@/components/HomeProductSlider";
import type { HomepagePerfumeCardData } from "@/types/homepage";

export default function PerfumeSlider({
  perfumes,
  title,
  id,
  href,
  description,
  eyebrow,
  accent,
}: {
  perfumes: HomepagePerfumeCardData[];
  title: string;
  id: string;
  href: string;
  description?: string;
  eyebrow?: string;
  accent?: string;
}) {
  return (
    <HomeProductSlider title={title} id={id} href={href} description={description} eyebrow={eyebrow} accent={accent}>
      {perfumes.map((perfume, index) => (
        <PerfumeCard
          key={perfume.id}
          id={perfume.id}
          name={perfume.name}
          inspiration={perfume.inspiration}
          inspirationBrand={perfume.inspirationBrand}
          category={perfume.category}
          categoryTags={perfume.categoryTags}
          categoryIds={perfume.categoryIds}
          image={perfume.images[0]}
          price={perfume.price}
          index={index}
          bestSeller={perfume.badges?.bestSeller}
          humeSpecial={perfume.badges?.humeSpecial}
          limitedStock={perfume.badges?.limitedStock}
          soldOut={perfume.badges?.soldOut}
          prioritizeImage={false}
          disableEntranceAnimation
        />
      ))}
    </HomeProductSlider>
  );
}
