import { NextRequest, NextResponse } from "next/server";

const headers = { "Cache-Control": "private, no-store, max-age=0" };

// Allows development to compile this small route before the first submission.
export function HEAD() {
  return new NextResponse(null, { status: 204, headers });
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ success: false, error: "Invalid sign-in origin" }, { status: 403, headers });
  }
  if (!process.env.ADMIN_API_TOKEN) {
    return NextResponse.json({ success: false, error: "Admin sign-in is not configured" }, { status: 503, headers });
  }
  try {
    const text = await request.text();
    if (text.length > 4096) return NextResponse.json({ success: false, error: "Invalid sign-in request" }, { status: 413, headers });
    const body = JSON.parse(text);
    if (typeof body?.token !== "string" || !body.token || body.token.length > 1024) {
      return NextResponse.json({ success: false, error: "Enter your admin token" }, { status: 400, headers });
    }
    if (body.token !== process.env.ADMIN_API_TOKEN) {
      return NextResponse.json({ success: false, error: "Invalid API Token" }, { status: 401, headers });
    }
    const response = NextResponse.json({ success: true }, { headers });
    const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, maxAge: 60 * 60 * 24 * 30, path: "/" };
    response.cookies.set("admin_token", body.token, options);
    response.cookies.set("hume_admin_internal", "1", options);
    return response;
  } catch {
    return NextResponse.json({ success: false, error: "Unable to complete sign-in. Please retry." }, { status: 400, headers });
  }
}
