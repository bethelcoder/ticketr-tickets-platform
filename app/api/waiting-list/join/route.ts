import { NextResponse } from "next/server";
import { joinWaitingList } from "@/lib/data/waitingList";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: Request) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { eventId } = await req.json();
        const result = await joinWaitingList(Number(eventId), userId);
        return NextResponse.json(result);
    } catch (err) {
        return NextResponse.json({ error: (err as Error).message }, { status: 400 });
    }
}
