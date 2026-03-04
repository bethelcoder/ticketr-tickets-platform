import { NextResponse } from "next/server";
import { getUserById } from "@/lib/data/users";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get("userId");
        if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

        const user = await getUserById(userId);
        return NextResponse.json(user);
    } catch {
        return NextResponse.json({ error: "Failed to get user" }, { status: 500 });
    }
}
