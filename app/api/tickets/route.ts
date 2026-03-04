import { NextResponse } from "next/server";
import { getUserTickets } from "@/lib/data/tickets";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get("userId");
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

        const tickets = await getUserTickets(userId);
        return NextResponse.json(tickets.map((r) => ({ ...r.ticket, event: r.event })));
    } catch {
        return NextResponse.json({ error: "Failed to fetch tickets" }, { status: 500 });
    }
}
