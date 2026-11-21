import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { COLLECTION_KEY, normalizeCollection } from "@/lib/visitor-analytics";
export async function getCollectionSettings() {
  const [row] = await db
    .select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, COLLECTION_KEY))
    .limit(1);
  return normalizeCollection(row?.value);
}
