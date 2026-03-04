import { db } from "@/lib/db";
import { sellerProfiles } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function getSellerProfile(userId: string) {
    const [profile] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, userId))
        .limit(1);
    return profile ?? null;
}

export async function upsertSellerProfile(
    userId: string,
    data: {
        fullName: string;
        idNumber: string;
        bankName: string;
        accountNumber: string;
        accountType: "cheque" | "savings" | "current";
    }
) {
    const existing = await getSellerProfile(userId);

    if (existing) {
        const [updated] = await db
            .update(sellerProfiles)
            .set({
                ...data,
                verificationStatus: "pending", // re-submit resets to pending review
                submittedAt: new Date(),
                updatedAt: new Date(),
            })
            .where(eq(sellerProfiles.userId, userId))
            .returning();
        return updated;
    }

    const [created] = await db
        .insert(sellerProfiles)
        .values({
            userId,
            ...data,
            verificationStatus: "pending",
            submittedAt: new Date(),
        })
        .returning();
    return created;
}

export async function updateVerificationStatus(
    userId: string,
    status: "verified" | "rejected",
    rejectionReason?: string
) {
    const [updated] = await db
        .update(sellerProfiles)
        .set({
            verificationStatus: status,
            rejectionReason: rejectionReason ?? null,
            updatedAt: new Date(),
        })
        .where(eq(sellerProfiles.userId, userId))
        .returning();
    return updated;
}
