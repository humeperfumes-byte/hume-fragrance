import "server-only";
import { like } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import {
  homepageCollectionSchema,
  HOMEPAGE_COLLECTION_PREFIX,
  HOMEPAGE_COLLECTION_TAG,
  type SavedHomepageCollection,
} from "@/lib/homepage-collections";

export async function getHomepageCollections(): Promise<SavedHomepageCollection[]> {
  const rows = await db.select().from(siteSettings)
    .where(like(siteSettings.key, `${HOMEPAGE_COLLECTION_PREFIX}%`));
  return rows.flatMap(row => {
    const parsed = homepageCollectionSchema.safeParse(row.value);
    return parsed.success && row.key === HOMEPAGE_COLLECTION_PREFIX + parsed.data.id
      ? [{ ...parsed.data, updatedAt: row.updatedAt.toISOString() }]
      : [];
  }).sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
}

const getPublicCollectionsCached = unstable_cache(
  async () => (await getHomepageCollections()).filter(collection => collection.enabled),
  ["homepage-collections-v1"],
  { revalidate: 300, tags: [HOMEPAGE_COLLECTION_TAG] },
);

export async function getPublicHomepageCollections() {
  try {
    return await getPublicCollectionsCached();
  } catch (error) {
    console.error("Homepage collections could not be loaded", error);
    return [];
  }
}
