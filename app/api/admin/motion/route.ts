import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { motionMedia } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
import { verifiedImagekitFile } from "@/lib/imagekit-server";
export const dynamic = "force-dynamic";
const details = z.object({ title: z.string().trim().min(1).max(180), caption: z.string().trim().max(1000), featured: z.boolean(), position: z.number().int().min(0).max(10000) });
export async function GET(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  try { return NextResponse.json({ items: await db.select().from(motionMedia).orderBy(asc(motionMedia.position), asc(motionMedia.createdAt)) }); }
  catch { return NextResponse.json({ error: "Gallery unavailable. Run npm run db:setup-motion if the table has not been installed." }, { status: 503 }); }
}
export async function POST(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  let stage: "validation" | "verification" | "database" = "validation";
  try {
    const data = details.extend({ fileId: z.string().min(1).max(200), galleryGroup: z.enum(["production","perfumes","shipping"]).default("production") }).parse(await request.json());
    stage = "verification";
    const verified = await verifiedImagekitFile(data.fileId);
    stage = "database";
    const [created] = await db.insert(motionMedia).values({ id: randomUUID(), title: data.title, caption: data.caption, featured: data.featured, position: data.position, galleryGroup: data.galleryGroup, providerFileId: data.fileId, ...verified }).onConflictDoNothing({ target: motionMedia.providerFileId }).returning();
    // A retry after a lost response must not duplicate the file or fail its unique constraint.
    const item = created || (await db.select().from(motionMedia).where(eq(motionMedia.providerFileId, data.fileId)).limit(1))[0];
    if (!item) throw new Error("Gallery record unavailable");
    return NextResponse.json({ item }, { status: created ? 201 : 200 });
  } catch {
    const error = stage === "validation" ? "Enter a title and valid gallery details." : stage === "verification" ? "ImageKit could not verify this file. Check your keys and ensure the file is in /hume-motion/. Retry saving; no new upload is needed." : "The file is in ImageKit, but the gallery database could not save it. Retry saving without uploading again.";
    return NextResponse.json({ error, code: `motion-${stage}-failed` }, { status: stage === "validation" ? 400 : 503 });
  }
}
const posterSchema = z.string().max(2000).refine(value => !value || (() => { try { const u = new URL(value); return u.protocol === "https:" && (u.hostname === "ik.imagekit.io" || Boolean(process.env.IMAGEKIT_URL_ENDPOINT && u.hostname === new URL(process.env.IMAGEKIT_URL_ENDPOINT).hostname)); } catch { return false; } })(), "Use an ImageKit cover URL");
export async function PATCH(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  try {
    const { id, ...values } = details.extend({ id: z.string().min(1), poster: posterSchema }).parse(await request.json());
    const [item] = await db.update(motionMedia).set(values).where(eq(motionMedia.id, id)).returning();
    return item ? NextResponse.json({ item }) : NextResponse.json({ error: "Media not found" }, { status: 404 });
  } catch { return NextResponse.json({ error: "Could not update gallery item. Use an ImageKit URL for the video cover." }, { status: 400 }); }
}
