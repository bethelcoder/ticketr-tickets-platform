import { NextResponse } from "next/server";
import { getEventAvailability } from "@/lib/data/events";

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    try {
        const { eventId } = await params;
        const availability = await getEventAvailability(Number(eventId));
        return NextResponse.json(availability);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch availability" }, { status: 500 });
    }
}
