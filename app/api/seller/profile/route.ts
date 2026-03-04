import { getSellerProfile, upsertSellerProfile } from "@/lib/data/sellerProfiles";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });
    const profile = await getSellerProfile(userId);
    return NextResponse.json(profile);
}

export async function POST(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { fullName, idNumber, bankName, accountNumber, accountType } = body;

    if (!fullName || !idNumber || !bankName || !accountNumber || !accountType) {
        return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    // Validate SA ID number format (13 digits)
    if (!/^\d{13}$/.test(idNumber)) {
        return NextResponse.json({ error: "SA ID number must be 13 digits" }, { status: 400 });
    }

    const profile = await upsertSellerProfile(userId, {
        fullName,
        idNumber,
        bankName,
        accountNumber,
        accountType,
    });

    return NextResponse.json(profile);
}
