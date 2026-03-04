import { NextResponse } from "next/server";
import { cancelEvent } from "@/lib/data/events";
import { auth } from "@clerk/nextjs/server";

export async function POST(
    _req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { eventId } = await params;
        const result = await cancelEvent(Number(eventId));
        return NextResponse.json(result);
    } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
}
