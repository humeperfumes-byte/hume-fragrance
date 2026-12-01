import { NextResponse } from "next/server";
export function GET() { return NextResponse.json({ failure_code: "INVALID_COUPON", failure_reason: "Apply your offer in your HUME bag before checkout" }, { headers: { "Cache-Control": "no-store" } }); }
export const POST = GET;
