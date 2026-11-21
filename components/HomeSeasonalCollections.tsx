import PerfumeSlider from "@/components/PerfumeSlider";
import {
  collectionProducts,
  COLLECTION_THEMES,
  type HomepageCollection,
} from "@/lib/homepage-collections";
import type { HomepagePerfumeCardData } from "@/types/homepage";

export default function HomeSeasonalCollections({ collections, perfumes }: {
  collections: HomepageCollection[];
  perfumes: HomepagePerfumeCardData[];
}) {
  return collections.filter(collection => collection.enabled).map(collection => {
    const selected = collectionProducts(collection, perfumes);
    if (!selected.length) return null;
    const theme = COLLECTION_THEMES[collection.theme];
    return (
      <div
        key={collection.id}
        data-analytics-section={`special_${collection.id}`}
        className="border-y border-black/5"
        style={{ backgroundColor: theme.background }}
      >
        <PerfumeSlider
          perfumes={selected}
          title={collection.title}
          description={collection.description}
          eyebrow="The seasonal edit"
          accent={theme.accent}
          id={`special-${collection.id}`}
          href={`/collections/${collection.id}`}
        />
      </div>
    );
  });
}
