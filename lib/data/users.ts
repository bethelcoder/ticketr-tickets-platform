import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function getUserById(userId: string) {
    const result = await db
        .select()
        .from(users)
        .where(eq(users.userId, userId))
        .limit(1);
    return result[0] ?? null;
}

export async function getUsersStripeConnectId(userId: string) {
    const result = await db
        .select({ stripeConnectId: users.stripeConnectId })
        .from(users)
        .where(eq(users.userId, userId))
        .limit(1);
    return result[0]?.stripeConnectId ?? null;
}

export async function updateOrCreateUserStripeConnectId(
    userId: string,
    stripeConnectId: string
) {
    const existing = await getUserById(userId);
    if (!existing) {
        throw new Error("User not found");
    }
    await db
        .update(users)
        .set({ stripeConnectId })
        .where(eq(users.userId, userId));
}

export async function upsertUser(data: {
    userId: string;
    name: string;
    email: string;
}) {
    const existing = await db
        .select()
        .from(users)
        .where(eq(users.userId, data.userId))
        .limit(1);

    if (existing[0]) {
        await db
            .update(users)
            .set({ name: data.name, email: data.email })
            .where(eq(users.userId, data.userId));
        return existing[0].id;
    }

    const inserted = await db
        .insert(users)
        .values({
            userId: data.userId,
            name: data.name,
            email: data.email,
        })
        .returning({ id: users.id });

    return inserted[0].id;
}
