import { NextResponse } from "next/server";
import { searchEvents } from "@/lib/data/events";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const q = searchParams.get("q") ?? "";
        const events = await searchEvents(q);
        return NextResponse.json(events);
    } catch {
        return NextResponse.json({ error: "Search failed" }, { status: 500 });
    }
}
