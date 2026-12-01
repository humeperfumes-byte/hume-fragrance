import { NextResponse } from "next/server";
// HUME validates and freezes offers before opening Magic Checkout.
export function GET() { return NextResponse.json({ promotions: [] }, { headers: { "Cache-Control": "no-store" } }); }
export const POST = GET;
