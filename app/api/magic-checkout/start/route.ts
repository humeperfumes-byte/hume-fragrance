import { NextRequest, NextResponse } from "next/server";
import { createSecurePayment } from "@/lib/secure-checkout";
import { getRequestHost, isRazorpayAllowedHost } from "@/lib/razorpay-domain";
import { isLocalMagicCheckoutPreview } from "@/lib/magic-checkout";

export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: NextRequest) {
  if (isLocalMagicCheckoutPreview(request.headers.get("host") || "")) return NextResponse.json({ error: "Local preview only. Complete Razorpay setup before starting payment." }, { status: 409, headers: { "Cache-Control": "no-store" } });
  if (!isRazorpayAllowedHost(getRequestHost(request.headers), process.env.RAZORPAY_ALLOWED_HOSTS)) return NextResponse.json({ error: "Online payment is unavailable on this domain" }, { status: 403 });
  return createSecurePayment(request, true);
}
