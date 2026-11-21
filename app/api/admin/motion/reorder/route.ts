import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { motionMedia } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
export async function POST(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  try {
    const { ids } = z.object({ ids: z.array(z.string().min(1)).max(1000).refine(ids => new Set(ids).size === ids.length) }).parse(await request.json());
    await db.transaction(async tx => {
      const current = await tx.select({ id: motionMedia.id }).from(motionMedia);
      if (current.length !== ids.length || current.some(item => !ids.includes(item.id))) throw new Error("Gallery changed. Refresh before reordering.");
      for (const [position, id] of ids.entries()) await tx.update(motionMedia).set({ position }).where(eq(motionMedia.id, id));
    });
    return NextResponse.json({ items: await db.select().from(motionMedia).orderBy(asc(motionMedia.position), asc(motionMedia.createdAt)) });
  } catch { return NextResponse.json({ error: "Could not reorder. Refresh the gallery and retry." }, { status: 400 }); }
}
