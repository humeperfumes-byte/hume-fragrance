import { NextResponse } from "next/server";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { ADMIN_CONTROLS_KEY, defaultAdminControls, normalizeAdminControls } from "@/lib/admin-settings";
import { eq } from "drizzle-orm";

export async function GET() {
  const magicCheckoutPreview = false;
  try {
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, ADMIN_CONTROLS_KEY))
      .limit(1);

    const settings = normalizeAdminControls(row?.value ?? defaultAdminControls);
    return NextResponse.json({ ...settings, magicCheckoutPreview }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load public settings:", error);
    return NextResponse.json({ ...defaultAdminControls, magicCheckoutEnabled: magicCheckoutPreview, magicCheckoutPreview }, { headers: { "Cache-Control": "no-store" } });
  }
}
