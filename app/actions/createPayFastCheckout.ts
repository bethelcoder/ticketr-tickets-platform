"use server";

import { buildPayFastForm, PAYFAST_URL } from "@/lib/payfast";
import { getEventById } from "@/lib/data/events";
import { getQueuePosition } from "@/lib/data/waitingList";
import baseUrl from "@/lib/baseUrl";
import { auth, currentUser } from "@clerk/nextjs/server";
import { PLATFORM } from "@/lib/constants";

export type PayFastCheckoutMetaData = {
    eventId: string;
    userId: string;
    waitingListId: string;
};

export type PayFastCheckoutResult =
    | { type: "free"; redirectUrl: string }
    | { type: "payfast"; url: string; fields: Record<string, string> };

export async function createPayFastCheckout({
    eventId,
}: {
    eventId: number;
}): Promise<PayFastCheckoutResult> {
    const { userId } = await auth();
    if (!userId) throw new Error("Not authenticated");

    const user = await currentUser();
    if (!user) throw new Error("User not found");

    const event = await getEventById(eventId);
    if (!event) throw new Error("Event not found");

    const queuePosition = await getQueuePosition(eventId, userId);
    if (!queuePosition || queuePosition.status !== "offered") {
        throw new Error("No valid ticket offer found");
    }

    if (!queuePosition.offerExpiresAt) {
        throw new Error("Ticket offer has no expiration date");
    }

    // ── Free events: skip payment ─────────────────────────────────────────
    if (event.isFree || event.price === 0) {
        return {
            type: "free",
            redirectUrl: `${baseUrl}/tickets/purchase-success?free=1&eventId=${eventId}&waitingListId=${queuePosition.id}`,
        };
    }

    // ── Paid events: build PayFast form fields ────────────────────────────
    // price is stored in cents; PayFast expects rands with 2 decimal places
    const ticketPriceCents = event.price;
    const serviceFeeCents = PLATFORM.SERVICE_FEE_CENTS;
    const totalCents = ticketPriceCents + serviceFeeCents;
    const totalRands = (totalCents / 100).toFixed(2);

    // Unique payment reference: eventId-waitingListId-timestamp
    const mPaymentId = `${eventId}-${queuePosition.id}-${Date.now()}`;

    const nameFirst =
        user.firstName ?? user.emailAddresses[0]?.emailAddress ?? "Customer";
    const email =
        user.emailAddresses[0]?.emailAddress ?? "noreply@example.com";

    const fields = buildPayFastForm({
        returnUrl: `${baseUrl}/tickets/purchase-success`,
        cancelUrl: `${baseUrl}/event/${eventId}`,
        notifyUrl: `${baseUrl}/api/webhooks/payfast`,
        nameFirst,
        email,
        mPaymentId,
        amountRands: totalRands,
        itemName: event.name.substring(0, 100),
        itemDescription: `Ticket + R${(PLATFORM.SERVICE_FEE_CENTS / 100).toFixed(2)} service fee`,
        eventId: String(eventId),
        userId,
        waitingListId: String(queuePosition.id),
    });

    return {
        type: "payfast",
        url: PAYFAST_URL,
        fields: fields as Record<string, string>,
    };
}
