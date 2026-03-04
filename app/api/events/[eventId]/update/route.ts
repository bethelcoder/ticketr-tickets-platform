import { NextResponse } from "next/server";
import { updateEvent, cancelEvent, updateEventImage } from "@/lib/data/events";
import { auth } from "@clerk/nextjs/server";

export async function PUT(
    req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { eventId } = await params;
        const body = await req.json();
        const id = await updateEvent(Number(eventId), body);
        return NextResponse.json({ id });
    } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
}
