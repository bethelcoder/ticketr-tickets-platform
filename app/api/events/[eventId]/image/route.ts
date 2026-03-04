import { NextResponse } from "next/server";
import { updateEventImage } from "@/lib/data/events";
import { auth } from "@clerk/nextjs/server";

export async function POST(
    req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { eventId } = await params;
        const { imageUrl } = await req.json();
        await updateEventImage(Number(eventId), imageUrl);
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: "Failed to update image" }, { status: 500 });
    }
}
