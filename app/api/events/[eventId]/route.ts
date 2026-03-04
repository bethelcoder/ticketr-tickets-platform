import { NextResponse } from "next/server";
import { getEventById } from "@/lib/data/events";

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    try {
        const { eventId } = await params;
        const event = await getEventById(Number(eventId));
        if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
        return NextResponse.json(event);
    } catch {
        return NextResponse.json({ error: "Failed to fetch event" }, { status: 500 });
    }
}
