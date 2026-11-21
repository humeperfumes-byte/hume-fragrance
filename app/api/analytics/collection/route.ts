import { NextRequest, NextResponse } from "next/server";
import { getCollectionSettings } from "@/lib/visitor-analytics-server";
export async function GET(request: NextRequest) {
  try {
    // An authenticated administrator's browsing is excluded from public analytics.
    const admin =
      !!process.env.ADMIN_API_TOKEN &&
      request.cookies.get("admin_token")?.value === process.env.ADMIN_API_TOKEN;
    const settings = await getCollectionSettings();
    return NextResponse.json(
      { ...settings, enabled: settings.enabled && !admin },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { enabled: false, retentionDays: 30 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
