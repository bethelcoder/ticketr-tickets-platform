import { NextResponse } from "next/server";
import { getEvents, createEvent } from "@/lib/data/events";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
    try {
        const events = await getEvents();
        return NextResponse.json(events);
    } catch (err) {
        return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();
        const event = await createEvent({ ...body, userId });
        return NextResponse.json(event);
    } catch (err) {
        return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
    }
}
