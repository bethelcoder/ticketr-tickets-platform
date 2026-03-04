import { db } from "@/lib/db";
import { tickets, events } from "@/lib/schema";
import { eq, and, or, inArray } from "drizzle-orm";
import { TICKET_STATUS } from "@/lib/constants";
import type { TicketStatus } from "@/lib/constants";

export async function getUserTicketForEvent(userId: string, eventId: number) {
    const result = await db
        .select()
        .from(tickets)
        .where(and(eq(tickets.userId, userId), eq(tickets.eventId, eventId)))
        .limit(1);
    return result[0] ?? null;
}

export async function getTicketWithDetails(ticketId: number) {
    const result = await db
        .select({
            ticket: tickets,
            event: events,
        })
        .from(tickets)
        .leftJoin(events, eq(tickets.eventId, events.id))
        .where(eq(tickets.id, ticketId))
        .limit(1);

    if (!result[0]) return null;
    return { ...result[0].ticket, event: result[0].event };
}

export async function getValidTicketsForEvent(eventId: number) {
    return db
        .select()
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                or(
                    eq(tickets.status, TICKET_STATUS.VALID),
                    eq(tickets.status, TICKET_STATUS.USED)
                )
            )
        );
}

export async function updateTicketStatus(ticketId: number, status: TicketStatus) {
    await db.update(tickets).set({ status }).where(eq(tickets.id, ticketId));
}

export async function createTicket(data: {
    eventId: number;
    userId: string;
    purchasedAt: number;
    status: TicketStatus;
    paymentIntentId?: string;
    amount?: number;
}) {
    const inserted = await db.insert(tickets).values(data).returning();
    return inserted[0];
}

export async function getUserTickets(userId: string) {
    return db
        .select({ ticket: tickets, event: events })
        .from(tickets)
        .leftJoin(events, eq(tickets.eventId, events.id))
        .where(eq(tickets.userId, userId));
}
