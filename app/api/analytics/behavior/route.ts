import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { analyticsInsert } from "@/lib/visitor-analytics-insert";
import { batchSchema } from "@/lib/visitor-analytics";
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin)
    return new NextResponse(null, { status: 403 });
  if (
    process.env.ADMIN_API_TOKEN &&
    req.cookies.get("admin_token")?.value === process.env.ADMIN_API_TOKEN
  )
    return new NextResponse(null, { status: 204 });
  if (/bot|crawler|spider|headless/i.test(req.headers.get("user-agent") || ""))
    return new NextResponse(null, { status: 204 });
  try {
    const text = await req.text();
    if (text.length > 24000) return new NextResponse(null, { status: 413 });
    const parsed = batchSchema.safeParse(JSON.parse(text));
    if (!parsed.success)
      return NextResponse.json(
        { error: "Invalid event batch" },
        { status: 400 },
      );
    const batch = parsed.data;
    const now = Date.now();
    const events = batch.events.filter(
      (e) =>
        !/^\/(admin|api|bill)(\/|$)/.test(e.path) &&
        Math.abs(now - e.time) < 86400000,
    );
    if (!events.length) return new NextResponse(null, { status: 204 });
    const rows = events.map((e) => ({
      id: e.id,
      session_id: batch.sessionId,
      event_type: e.type,
      path: e.path,
      element_text: e.label || null,
      section_name: e.section || null,
      scroll_depth: e.scroll ?? null,
      dwell_time_ms: e.activeMs ?? null,
      payload: {
        v: 2,
        visitorId: batch.visitorId,
        device: batch.device,
        referrer: batch.referrer || "",
        source: batch.source || "",
        medium: batch.medium || "",
        campaign: batch.campaign || "",
        target: e.target || "",
        time: e.time,
        ...(e.quiz ? { quiz: e.quiz } : {}),
      },
    }));
    // The database switch gates the insert itself, including queued/stale clients. No IPs, form values or raw user agents are stored.
    await db.execute(analyticsInsert(rows));
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { error: "Analytics unavailable" },
      { status: 503 },
    );
  }
}
