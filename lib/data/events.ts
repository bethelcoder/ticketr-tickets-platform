import { db } from "@/lib/db";
import { events, tickets, waitingList } from "@/lib/schema";
import { eq, and, or, ilike, isNull, not } from "drizzle-orm";
import { TICKET_STATUS, WAITING_LIST_STATUS } from "@/lib/constants";

export async function getEvents() {
    return db
        .select()
        .from(events)
        .where(or(eq(events.isCancelled, false), isNull(events.isCancelled)));
}

export async function getEventById(eventId: number) {
    const result = await db
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .limit(1);
    return result[0] ?? null;
}

export async function createEvent(data: {
    name: string;
    description: string;
    location: string;
    eventDate: number;
    price: number;
    totalTickets: number;
    userId: string;
}) {
    const inserted = await db.insert(events).values(data).returning();
    return inserted[0];
}

export async function updateEvent(
    eventId: number,
    data: {
        name: string;
        description: string;
        location: string;
        eventDate: number;
        price: number;
        totalTickets: number;
    }
) {
    // Get current event to check tickets sold
    const event = await getEventById(eventId);
    if (!event) throw new Error("Event not found");

    const soldTickets = await db
        .select()
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                or(eq(tickets.status, "valid"), eq(tickets.status, "used"))
            )
        );

    if (data.totalTickets < soldTickets.length) {
        throw new Error(
            `Cannot reduce total tickets below ${soldTickets.length} (already sold)`
        );
    }

    await db.update(events).set(data).where(eq(events.id, eventId));
    return eventId;
}

export async function updateEventImage(eventId: number, imageUrl: string | null) {
    await db
        .update(events)
        .set({ imageUrl: imageUrl ?? null })
        .where(eq(events.id, eventId));
}

export async function cancelEvent(eventId: number) {
    const event = await getEventById(eventId);
    if (!event) throw new Error("Event not found");

    const activeTickets = await db
        .select()
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                or(eq(tickets.status, "valid"), eq(tickets.status, "used"))
            )
        );

    if (activeTickets.length > 0) {
        throw new Error(
            "Cannot cancel event with active tickets. Please refund all tickets first."
        );
    }

    await db.update(events).set({ isCancelled: true }).where(eq(events.id, eventId));

    // Delete waiting list entries
    await db.delete(waitingList).where(eq(waitingList.eventId, eventId));

    return { success: true };
}

export async function searchEvents(searchTerm: string) {
    const term = `%${searchTerm.toLowerCase()}%`;
    return db
        .select()
        .from(events)
        .where(
            and(
                or(eq(events.isCancelled, false), isNull(events.isCancelled)),
                or(
                    ilike(events.name, term),
                    ilike(events.description, term),
                    ilike(events.location, term)
                )
            )
        );
}

export type EventMetrics = {
    soldTickets: number;
    refundedTickets: number;
    cancelledTickets: number;
    revenue: number;
};

export async function getSellerEvents(userId: string) {
    const userEvents = await db
        .select()
        .from(events)
        .where(eq(events.userId, userId));

    const eventsWithMetrics = await Promise.all(
        userEvents.map(async (event) => {
            const allTickets = await db
                .select()
                .from(tickets)
                .where(eq(tickets.eventId, event.id));

            const validTickets = allTickets.filter(
                (t) => t.status === "valid" || t.status === "used"
            );
            const refundedTickets = allTickets.filter((t) => t.status === "refunded");
            const cancelledTickets = allTickets.filter(
                (t) => t.status === "cancelled"
            );

            const metrics: EventMetrics = {
                soldTickets: validTickets.length,
                refundedTickets: refundedTickets.length,
                cancelledTickets: cancelledTickets.length,
                revenue: validTickets.length * event.price,
            };

            return { ...event, metrics };
        })
    );

    return eventsWithMetrics;
}

export async function getEventAvailability(eventId: number) {
    const event = await getEventById(eventId);
    if (!event) throw new Error("Event not found");

    const purchasedCount = await db
        .select()
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                or(eq(tickets.status, "valid"), eq(tickets.status, "used"))
            )
        )
        .then((t) => t.length);

    const now = Date.now();
    const activeOffersRows = await db
        .select()
        .from(waitingList)
        .where(
            and(
                eq(waitingList.eventId, eventId),
                eq(waitingList.status, WAITING_LIST_STATUS.OFFERED)
            )
        );
    const activeOffers = activeOffersRows.filter(
        (e) => (e.offerExpiresAt ?? 0) > now
    ).length;

    const totalReserved = purchasedCount + activeOffers;

    return {
        isSoldOut: totalReserved >= event.totalTickets,
        totalTickets: event.totalTickets,
        purchasedCount,
        activeOffers,
        remainingTickets: Math.max(0, event.totalTickets - totalReserved),
        available: event.totalTickets - totalReserved > 0,
        availableSpots: Math.max(0, event.totalTickets - totalReserved),
    };
}
