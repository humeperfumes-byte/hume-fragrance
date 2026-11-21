import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PerfumeCard from "@/components/PerfumeCard";
import { getAllPublicProducts } from "@/lib/db/products";
import { getPublicHomepageCollections } from "@/lib/db/homepage-collections";
import { collectionProducts, COLLECTION_THEMES } from "@/lib/homepage-collections";
import { SITE_URL } from "@/lib/site";

export const revalidate = 300;
type PageProps = { params: Promise<{ id: string }> };

async function findCollection(id: string) {
  return (await getPublicHomepageCollections()).find(collection => collection.id === id);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const collection = await findCollection((await params).id);
  if (!collection) notFound();
  return {
    title: collection.title,
    description: collection.description || `Explore the ${collection.title} fragrance collection from HUME.`,
    alternates: { canonical: `${SITE_URL}/collections/${collection.id}` },
  };
}

export default async function CollectionPage({ params }: PageProps) {
  const collection = await findCollection((await params).id);
  if (!collection) notFound();
  const perfumes = collectionProducts(collection, await getAllPublicProducts());
  const theme = COLLECTION_THEMES[collection.theme];
  return (
    <>
      <Header />
      <main className="min-h-screen pb-16 pt-28 md:pt-36">
        <div className="container-luxury">
          <header className="mb-8 rounded-2xl px-5 py-7 md:px-8" style={{ backgroundColor: theme.background }}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: theme.accent }}>The seasonal edit</p>
            <h1 className="font-serif text-4xl md:text-6xl">{collection.title}</h1>
            {collection.description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{collection.description}</p>}
          </header>
          {perfumes.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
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
                  prioritizeImage={index < 2}
                  disableEntranceAnimation
                />
              ))}
            </div>
          ) : <p className="py-8 text-sm text-muted-foreground">These perfumes are currently unavailable. Check back soon.</p>}
        </div>
      </main>
      <Footer />
    </>
  );
}
