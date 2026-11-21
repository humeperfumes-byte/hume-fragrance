import { NextRequest, NextResponse } from "next/server";
import { requireAdminToken } from "@/lib/admin-auth";
import { imagekitConfig, uploadAuthentication } from "@/lib/imagekit-server";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  return NextResponse.json({ configured: imagekitConfig().configured }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest) {
  const denied = requireAdminToken(request); if (denied) return denied;
  try { return NextResponse.json(uploadAuthentication(), { headers: { "Cache-Control": "no-store" } }); }
  catch { return NextResponse.json({ error: "Add IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY to enable uploads." }, { status: 503 }); }
}
