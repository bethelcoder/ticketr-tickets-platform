import { getSellerPayouts } from "@/lib/data/payouts";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const sellerId = searchParams.get("sellerId");
    if (!sellerId) return NextResponse.json({ error: "sellerId required" }, { status: 400 });
    const result = await getSellerPayouts(sellerId);
    return NextResponse.json(result);
}
