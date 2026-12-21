import { NextRequest, NextResponse } from "next/server";
import { sendDueOrderReviewEmails } from "@/lib/order-review-reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? request.headers.get("authorization") === `Bearer ${secret}`
    : request.headers.get("user-agent")?.toLowerCase().includes("vercel-cron") ?? false;
  if (!authorized) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await sendDueOrderReviewEmails()) });
  } catch (error) {
    console.error("Order review reminder cron failed:", error);
    return NextResponse.json({ ok: false, error: "Could not process due review emails." }, { status: 500 });
  }
}
