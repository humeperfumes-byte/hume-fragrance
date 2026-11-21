import { z } from "zod";

export const HOMEPAGE_COLLECTION_PREFIX = "home-collection:";
export const HOMEPAGE_COLLECTION_TAG = "homepage-collections";
export const COLLECTION_THEMES = {
  evergreen: { label: "Evergreen", background: "#f0f4ef", accent: "#284d37" },
  champagne: { label: "Champagne", background: "#faf4e9", accent: "#795a29" },
  blush: { label: "Blush", background: "#fbf0f0", accent: "#8b4557" },
} as const;

export const homepageCollectionSchema = z.object({
  id: z.string().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).default(""),
  theme: z.enum(["evergreen", "champagne", "blush"]).default("champagne"),
  enabled: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10000).default(100),
  productIds: z.array(z.string().min(1).max(255)).max(100)
    .transform(ids => [...new Set(ids)]),
}).refine(collection => !collection.enabled || collection.productIds.length > 0, {
  message: "Choose at least one perfume before showing this collection.",
  path: ["productIds"],
});

export type HomepageCollection = z.infer<typeof homepageCollectionSchema>;
export type SavedHomepageCollection = HomepageCollection & { updatedAt: string };
export type CollectionTheme = HomepageCollection["theme"];

export function collectionSlug(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80).replace(/-$/, "");
}

export function collectionProducts<T extends {
  id: string;
  visibility?: string;
  badges?: { soldOut?: boolean; comingSoon?: boolean };
}>(collection: HomepageCollection, products: T[]): T[] {
  const available = new Map(products
    .filter(product => product.visibility !== "seo_only" && !product.badges?.soldOut && !product.badges?.comingSoon)
    .map(product => [product.id, product]));
  return collection.productIds.flatMap(id => {
    const product = available.get(id);
    return product ? [product] : [];
  });
}
