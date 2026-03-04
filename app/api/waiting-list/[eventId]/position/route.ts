import { NextResponse } from "next/server";
import { getQueuePosition } from "@/lib/data/waitingList";

export async function GET(
    req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    try {
        const { eventId } = await params;
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get("userId");
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

        const position = await getQueuePosition(Number(eventId), userId);
        return NextResponse.json(position);
    } catch {
        return NextResponse.json({ error: "Failed to get queue position" }, { status: 500 });
    }
}
