import { NextResponse } from "next/server";
import { getTicketWithDetails } from "@/lib/data/tickets";
import { getUserTicketForEvent } from "@/lib/data/tickets";

export async function GET(
    req: Request,
    { params }: { params: Promise<{ ticketId: string }> }
) {
    try {
        const { ticketId } = await params;
        const { searchParams } = new URL(req.url);
        const eventId = searchParams.get("eventId");
        const userId = searchParams.get("userId");

        // Support fetching by eventId+userId (for getUserTicketForEvent)
        if (eventId && userId) {
            const ticket = await getUserTicketForEvent(userId, Number(eventId));
            return NextResponse.json(ticket);
        }

        const ticket = await getTicketWithDetails(Number(ticketId));
        if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
        return NextResponse.json(ticket);
    } catch {
        return NextResponse.json({ error: "Failed to fetch ticket" }, { status: 500 });
    }
}
