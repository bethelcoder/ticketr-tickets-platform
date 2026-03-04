import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: Request) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const form = await req.formData();
        const file = form.get("file") as File;
        if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

        const blob = await put(`events/${Date.now()}-${file.name}`, file, {
            access: "public",
        });

        return NextResponse.json({ url: blob.url });
    } catch (err) {
        return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
}
