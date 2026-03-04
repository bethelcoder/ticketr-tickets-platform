import { db } from "@/lib/db";
import { waitingList, events, tickets, rateLimitBuckets } from "@/lib/schema";
import { eq, and, or, lt, asc, sql } from "drizzle-orm";
import { DURATIONS, WAITING_LIST_STATUS, RATE_LIMIT } from "@/lib/constants";

// ── Rate limiting ──────────────────────────────────────────────────────────

async function checkRateLimit(key: string): Promise<{ ok: boolean; retryAfterMs: number }> {
    const now = Date.now();
    const windowStart = now - RATE_LIMIT.QUEUE_JOIN_WINDOW_MS;

    // Upsert: get or create bucket
    const existing = await db
        .select()
        .from(rateLimitBuckets)
        .where(eq(rateLimitBuckets.key, key))
        .limit(1);

    if (!existing[0] || existing[0].windowStart < windowStart) {
        // New window — reset count
        await db
            .insert(rateLimitBuckets)
            .values({ key, count: 1, windowStart: now })
            .onConflictDoUpdate({
                target: rateLimitBuckets.key,
                set: { count: 1, windowStart: now, updatedAt: new Date() },
            });
        return { ok: true, retryAfterMs: 0 };
    }

    const bucket = existing[0];
    if (bucket.count >= RATE_LIMIT.QUEUE_JOIN_MAX) {
        const retryAfterMs = bucket.windowStart + RATE_LIMIT.QUEUE_JOIN_WINDOW_MS - now;
        return { ok: false, retryAfterMs: Math.max(0, retryAfterMs) };
    }

    // Increment count
    await db
        .update(rateLimitBuckets)
        .set({ count: sql`${rateLimitBuckets.count} + 1`, updatedAt: new Date() })
        .where(eq(rateLimitBuckets.key, key));

    return { ok: true, retryAfterMs: 0 };
}

// ── Queue position ─────────────────────────────────────────────────────────

export async function getQueuePosition(eventId: number, userId: string) {
    const entry = await db
        .select()
        .from(waitingList)
        .where(
            and(
                eq(waitingList.eventId, eventId),
                eq(waitingList.userId, userId),
                // Exclude expired
                or(
                    eq(waitingList.status, WAITING_LIST_STATUS.WAITING),
                    eq(waitingList.status, WAITING_LIST_STATUS.OFFERED),
                    eq(waitingList.status, WAITING_LIST_STATUS.PURCHASED)
                )
            )
        )
        .limit(1);

    if (!entry[0]) return null;

    // Count people ahead in line
    const peopleAhead = await db
        .select()
        .from(waitingList)
        .where(
            and(
                eq(waitingList.eventId, eventId),
                lt(waitingList.createdAt, entry[0].createdAt),
                or(
                    eq(waitingList.status, WAITING_LIST_STATUS.WAITING),
                    eq(waitingList.status, WAITING_LIST_STATUS.OFFERED)
                )
            )
        )
        .then((rows) => rows.length);

    return { ...entry[0], position: peopleAhead + 1 };
}

// ── Process queue (offer tickets to waiting users) ────────────────────────

export async function processQueue(eventId: number) {
    const event = await db
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .limit(1);
    if (!event[0]) throw new Error("Event not found");

    const purchasedCount = await db
        .select()
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                or(eq(tickets.status, "valid"), eq(tickets.status, "used"))
            )
        )
        .then((r) => r.length);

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

    const availableSpots = event[0].totalTickets - (purchasedCount + activeOffers);
    if (availableSpots <= 0) return;

    // Get next waiting users
    const waitingUsers = await db
        .select()
        .from(waitingList)
        .where(
            and(
                eq(waitingList.eventId, eventId),
                eq(waitingList.status, WAITING_LIST_STATUS.WAITING)
            )
        )
        .orderBy(asc(waitingList.createdAt))
        .limit(availableSpots);

    const offerExpiry = Date.now() + DURATIONS.TICKET_OFFER;

    for (const user of waitingUsers) {
        await db
            .update(waitingList)
            .set({
                status: WAITING_LIST_STATUS.OFFERED,
                offerExpiresAt: offerExpiry,
            })
            .where(eq(waitingList.id, user.id));
    }
}

// ── Join waiting list ─────────────────────────────────────────────────────

export async function joinWaitingList(eventId: number, userId: string) {
    // Rate limit check
    const rateLimitKey = `queueJoin:${userId}`;
    const rateLimit = await checkRateLimit(rateLimitKey);
    if (!rateLimit.ok) {
        const minutes = Math.ceil(rateLimit.retryAfterMs / (60 * 1000));
        throw new Error(
            `You've joined the waiting list too many times. Please wait ${minutes} minutes before trying again.`
        );
    }

    // Check for existing (non-expired) entry
    const existing = await db
        .select()
        .from(waitingList)
        .where(
            and(
                eq(waitingList.userId, userId),
                eq(waitingList.eventId, eventId),
                or(
                    eq(waitingList.status, WAITING_LIST_STATUS.WAITING),
                    eq(waitingList.status, WAITING_LIST_STATUS.OFFERED),
                    eq(waitingList.status, WAITING_LIST_STATUS.PURCHASED)
                )
            )
        )
        .limit(1);

    if (existing[0]) {
        throw new Error("Already in waiting list for this event");
    }

    const event = await db
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .limit(1);
    if (!event[0]) throw new Error("Event not found");

    // Check availability
    const purchasedCount = await db
        .select()
        .from(tickets)
        .where(
            and(
                eq(tickets.eventId, eventId),
                or(eq(tickets.status, "valid"), eq(tickets.status, "used"))
            )
        )
        .then((r) => r.length);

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

    const available = event[0].totalTickets - (purchasedCount + activeOffers) > 0;

    if (available) {
        await db.insert(waitingList).values({
            eventId,
            userId,
            status: WAITING_LIST_STATUS.OFFERED,
            offerExpiresAt: Date.now() + DURATIONS.TICKET_OFFER,
        });
    } else {
        await db.insert(waitingList).values({
            eventId,
            userId,
            status: WAITING_LIST_STATUS.WAITING,
        });
    }

    return {
        success: true,
        status: available ? WAITING_LIST_STATUS.OFFERED : WAITING_LIST_STATUS.WAITING,
        message: available
            ? "Ticket offered - you have 30 minutes to purchase"
            : "Added to waiting list - you'll be notified when a ticket becomes available",
    };
}

// ── Expire a single offer ─────────────────────────────────────────────────

export async function expireOffer(waitingListId: number, eventId: number) {
    const offer = await db
        .select()
        .from(waitingList)
        .where(eq(waitingList.id, waitingListId))
        .limit(1);

    if (!offer[0] || offer[0].status !== WAITING_LIST_STATUS.OFFERED) return;

    await db
        .update(waitingList)
        .set({ status: WAITING_LIST_STATUS.EXPIRED })
        .where(eq(waitingList.id, waitingListId));

    await processQueue(eventId);
}

// ── Cleanup expired offers (runs on cron every minute) ───────────────────

export async function cleanupExpiredOffers() {
    const now = Date.now();

    const expiredOffers = await db
        .select()
        .from(waitingList)
        .where(
            and(
                eq(waitingList.status, WAITING_LIST_STATUS.OFFERED),
                lt(waitingList.offerExpiresAt, now)
            )
        );

    // Group by eventId
    const grouped: Record<number, typeof expiredOffers> = {};
    for (const offer of expiredOffers) {
        if (!grouped[offer.eventId]) grouped[offer.eventId] = [];
        grouped[offer.eventId].push(offer);
    }

    for (const [eventIdStr, offers] of Object.entries(grouped)) {
        await Promise.all(
            offers.map((offer) =>
                db
                    .update(waitingList)
                    .set({ status: WAITING_LIST_STATUS.EXPIRED })
                    .where(eq(waitingList.id, offer.id))
            )
        );
        await processQueue(Number(eventIdStr));
    }
}

// ── Release ticket offer ──────────────────────────────────────────────────

export async function releaseTicket(eventId: number, waitingListId: number) {
    const entry = await db
        .select()
        .from(waitingList)
        .where(eq(waitingList.id, waitingListId))
        .limit(1);

    if (!entry[0] || entry[0].status !== WAITING_LIST_STATUS.OFFERED) {
        throw new Error("No valid ticket offer found");
    }

    await db
        .update(waitingList)
        .set({ status: WAITING_LIST_STATUS.EXPIRED })
        .where(eq(waitingList.id, waitingListId));

    await processQueue(eventId);
}

// ── Purchase ticket (called from webhook) ────────────────────────────────

export async function purchaseTicket(data: {
    eventId: number;
    userId: string;
    waitingListId: number;
    paymentIntentId: string;
    amount: number;
}) {
    const entry = await db
        .select()
        .from(waitingList)
        .where(eq(waitingList.id, data.waitingListId))
        .limit(1);

    if (!entry[0]) throw new Error("Waiting list entry not found");
    if (entry[0].status !== WAITING_LIST_STATUS.OFFERED)
        throw new Error("Invalid waiting list status - ticket offer may have expired");
    if (entry[0].userId !== data.userId)
        throw new Error("Waiting list entry does not belong to this user");

    const event = await db
        .select()
        .from(events)
        .where(eq(events.id, data.eventId))
        .limit(1);

    if (!event[0]) throw new Error("Event not found");
    if (event[0].isCancelled) throw new Error("Event is no longer active");

    // Create ticket
    await db.insert(tickets).values({
        eventId: data.eventId,
        userId: data.userId,
        purchasedAt: Date.now(),
        status: "valid",
        paymentIntentId: data.paymentIntentId,
        amount: data.amount,
    });

    // Update waiting list entry
    await db
        .update(waitingList)
        .set({ status: WAITING_LIST_STATUS.PURCHASED })
        .where(eq(waitingList.id, data.waitingListId));

    // Process queue for next person
    await processQueue(data.eventId);
}

// ── Get user waiting list entries ─────────────────────────────────────────

export async function getUserWaitingList(userId: string) {
    return db
        .select({ entry: waitingList, event: events })
        .from(waitingList)
        .leftJoin(events, eq(waitingList.eventId, events.id))
        .where(eq(waitingList.userId, userId));
}
