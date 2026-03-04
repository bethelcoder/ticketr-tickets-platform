import { cleanupExpiredOffers } from "@/lib/data/waitingList";

export async function GET(req: Request) {
    // Protect with CRON_SECRET
    const secret = req.headers.get("authorization")?.replace("Bearer ", "");
    if (secret !== process.env.CRON_SECRET) {
        return new Response("Unauthorized", { status: 401 });
    }

    try {
        await cleanupExpiredOffers();
        return new Response(JSON.stringify({ success: true }), { status: 200 });
    } catch (err) {
        return new Response(JSON.stringify({ error: "Cleanup failed" }), { status: 500 });
    }
}
