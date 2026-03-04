import { verifyPayFastITN } from "@/lib/payfast";
import { purchaseTicket } from "@/lib/data/waitingList";

export async function POST(req: Request) {
    console.log("PayFast ITN received");

    const rawBody = await req.text();

    // Extract the requester IP (optional, used for logging only in this implementation)
    const forwardedFor = req.headers.get("x-forwarded-for");
    const requestIP = forwardedFor?.split(",")[0].trim();

    let payload;
    try {
        payload = await verifyPayFastITN(rawBody, requestIP);
        console.log("PayFast ITN verified:", payload.pf_payment_id, payload.payment_status);
    } catch (err) {
        console.error("PayFast ITN verification failed:", err);
        // PayFast requires a 200 response even on errors, but we log the failure
        return new Response("Invalid ITN", { status: 200 });
    }

    // Only process completed payments
    if (payload.payment_status !== "COMPLETE") {
        console.log("PayFast ITN: payment not complete, status:", payload.payment_status);
        return new Response(null, { status: 200 });
    }

    const eventId = Number(payload.custom_str1);
    const userId = payload.custom_str2;
    const waitingListId = Number(payload.custom_str3);
    const amountRands = parseFloat(payload.amount_gross);
    const amountCents = Math.round(amountRands * 100);

    if (!eventId || !userId || !waitingListId) {
        console.error("PayFast ITN: missing metadata", { eventId, userId, waitingListId });
        return new Response(null, { status: 200 });
    }

    try {
        await purchaseTicket({
            eventId,
            userId,
            waitingListId,
            paymentIntentId: payload.pf_payment_id, // PayFast's unique payment ID
            amount: amountCents,
        });
        console.log("PayFast ITN: ticket purchased successfully", {
            eventId,
            userId,
            waitingListId,
            paymentId: payload.pf_payment_id,
        });
    } catch (err) {
        console.error("PayFast ITN: error purchasing ticket:", err);
    }

    // PayFast always expects HTTP 200
    return new Response(null, { status: 200 });
}
