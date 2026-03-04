import { NextResponse } from "next/server";
import { upsertUser } from "@/lib/data/users";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const id = await upsertUser(body);
        return NextResponse.json({ id });
    } catch (err) {
        return NextResponse.json({ error: "Failed to sync user" }, { status: 500 });
    }
}
