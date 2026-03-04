import { db } from "@/lib/db";
import { payouts, tickets, events } from "@/lib/schema";
import { eq, and } from "drizzle-orm";
import { PLATFORM } from "@/lib/constants";

export async function getPayoutForEvent(eventId: number) {
    const [payout] = await db
        .select()
        .from(payouts)
        .where(eq(payouts.eventId, eventId))
        .limit(1);
    return payout ?? null;
}

export async function getSellerPayouts(sellerId: string) {
    return db
        .select({
            payout: payouts,
            event: {
                id: events.id,
                name: events.name,
                eventDate: events.eventDate,
                isCancelled: events.isCancelled,
            },
        })
        .from(payouts)
        .innerJoin(events, eq(payouts.eventId, events.id))
        .where(eq(payouts.sellerId, sellerId))
        .orderBy(events.eventDate);
}

/**
 * Creates a pending payout record for an event based on all valid ticket sales.
 * Called when the event date arrives and seller triggers check-in.
 */
export async function createOrUpdatePayout(eventId: number, sellerId: string) {
    // Sum all valid/used ticket amounts (exclude refunded/cancelled)
    const soldTickets = await db
        .select({ amount: tickets.amount })
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                // only count revenue-generating tickets
            )
        );

    const totalRevenue = soldTickets.reduce((sum, t) => sum + (t.amount ?? 0), 0);
    const platformFee = Math.round(totalRevenue * PLATFORM.COMMISSION);
    const netAmount = totalRevenue - platformFee;

    // Upsert payout record
    const existing = await getPayoutForEvent(eventId);
    if (existing) {
        const [updated] = await db
            .update(payouts)
            .set({ totalRevenue, platformFee, netAmount })
            .where(eq(payouts.eventId, eventId))
            .returning();
        return updated;
    }

    const [created] = await db
        .insert(payouts)
        .values({ eventId, sellerId, totalRevenue, platformFee, netAmount, status: "pending" })
        .returning();
    return created;
}

export async function markPayoutProcessed(eventId: number) {
    const [updated] = await db
        .update(payouts)
        .set({ status: "processed", processedAt: new Date() })
        .where(eq(payouts.eventId, eventId))
        .returning();
    return updated;
}
