import { NextResponse } from "next/server";
import { releaseTicket } from "@/lib/data/waitingList";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: Request) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { eventId, waitingListId } = await req.json();
        await releaseTicket(Number(eventId), Number(waitingListId));
        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: (err as Error).message }, { status: 400 });
    }
}
