import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { products, siteSettings } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
import { getHomepageCollections } from "@/lib/db/homepage-collections";
import {
  homepageCollectionSchema,
  HOMEPAGE_COLLECTION_PREFIX,
  HOMEPAGE_COLLECTION_TAG,
} from "@/lib/homepage-collections";

export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

function authorize(request: NextRequest) {
  const denied = requireAdminToken(request);
  if (denied) return denied;
  const origin = request.headers.get("origin");
  return request.method !== "GET" && origin && origin !== request.nextUrl.origin
    ? json({ error: "Invalid origin" }, 403) : null;
}

export async function GET(request: NextRequest) {
  const denied = authorize(request);
  if (denied) return denied;
  try {
    const [collections, catalogue] = await Promise.all([
      getHomepageCollections(),
      db.select({
        id: products.id, name: products.name, images: products.images,
        gender: products.gender, price: products.price, badges: products.badges,
      }).from(products).where(eq(products.visibility, "public")).orderBy(products.name),
    ]);
    return json({ collections, products: catalogue.map(product => ({ ...product, price: Number(product.price) })) });
  } catch {
    return json({ error: "Could not load homepage specials. Try again." }, 503);
  }
}

const requestSchema = z.object({
  collection: homepageCollectionSchema,
  expectedUpdatedAt: z.string().datetime().optional(),
});

async function save(request: NextRequest, creating: boolean) {
  const denied = authorize(request);
  if (denied) return denied;
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Check the collection details." }, 400);
  const { collection, expectedUpdatedAt } = parsed.data;
  if (!creating && !expectedUpdatedAt) return json({ error: "Reload the collection before saving." }, 400);
  try {
    if (collection.productIds.length) {
      const eligible = await db.select({ id: products.id }).from(products)
        .where(and(inArray(products.id, collection.productIds), eq(products.visibility, "public")));
      if (eligible.length !== collection.productIds.length) {
        return json({ error: "Some selected perfumes are no longer public. Reload and update your selection." }, 400);
      }
    }
    const key = HOMEPAGE_COLLECTION_PREFIX + collection.id;
    const saved = await db.transaction(async tx => {
      if (creating) {
        const [row] = await tx.insert(siteSettings).values({ key, value: collection })
          .onConflictDoNothing().returning();
        return row ? { collection: { ...collection, updatedAt: row.updatedAt.toISOString() } } : null;
      }
      const [current] = await tx.select().from(siteSettings).where(eq(siteSettings.key, key)).for("update");
      if (!current || current.updatedAt.toISOString() !== expectedUpdatedAt) return null;
      const updatedAt = new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1));
      await tx.update(siteSettings).set({ value: collection, updatedAt }).where(eq(siteSettings.key, key));
      return { collection: { ...collection, updatedAt: updatedAt.toISOString() } };
    });
    if (!saved) return json({ error: creating
      ? "A collection with this address already exists. Use a different title."
      : "This collection changed in another tab. Reload before saving to avoid overwriting it." }, 409);
    revalidateTag(HOMEPAGE_COLLECTION_TAG, { expire: 0 });
    revalidatePath("/");
    revalidatePath("/collections/[id]", "page");
    return json(saved, creating ? 201 : 200);
  } catch {
    return json({ error: "The collection could not be saved. Your edits are still here." }, 503);
  }
}

export const POST = (request: NextRequest) => save(request, true);
export const PUT = (request: NextRequest) => save(request, false);
