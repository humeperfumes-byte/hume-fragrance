import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { motionMedia } from "@/db/schema";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const items = await db.select({ galleryGroup: motionMedia.galleryGroup, id: motionMedia.id, title: motionMedia.title, caption: motionMedia.caption, kind: motionMedia.kind, url: motionMedia.url, poster: motionMedia.poster, featured: motionMedia.featured, position: motionMedia.position }).from(motionMedia).where(eq(motionMedia.featured, true)).orderBy(asc(motionMedia.position), asc(motionMedia.createdAt));
    return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Gallery temporarily unavailable" }, { status: 503 }); }
}
