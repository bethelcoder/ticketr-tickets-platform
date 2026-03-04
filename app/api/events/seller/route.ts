import { NextResponse } from "next/server";
import { getSellerEvents } from "@/lib/data/events";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get("userId");
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

        const events = await getSellerEvents(userId);
        return NextResponse.json(events);
    } catch {
        return NextResponse.json({ error: "Failed to fetch seller events" }, { status: 500 });
    }
}
