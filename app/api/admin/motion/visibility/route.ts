import { inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { motionMedia } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";

const visibility = z.object({
  ids: z.array(z.string().uuid()).min(1).max(1000).transform(ids => [...new Set(ids)]),
  featured: z.boolean(),
});

export async function PATCH(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  try {
    const { ids, featured } = visibility.parse(await request.json());
    const updated = await db.update(motionMedia).set({ featured }).where(inArray(motionMedia.id, ids)).returning({ id: motionMedia.id });
    return NextResponse.json({ ids: updated.map(item => item.id), featured }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof z.ZodError ? "Select valid media to update." : "Could not update visibility. Please retry." }, { status: error instanceof z.ZodError ? 400 : 503 });
  }
}
