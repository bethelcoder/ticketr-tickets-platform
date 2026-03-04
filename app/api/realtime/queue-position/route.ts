import { getQueuePosition } from "@/lib/data/waitingList";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");
    const userId = searchParams.get("userId");

    if (!eventId || !userId) {
        return new Response("eventId and userId required", { status: 400 });
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const send = async () => {
                if (req.signal.aborted) return;
                try {
                    const position = await getQueuePosition(Number(eventId), userId);
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(position)}\n\n`));
                } catch {
                    // ignore
                }
            };

            await send();
            const interval = setInterval(send, 3000);

            req.signal.addEventListener("abort", () => {
                clearInterval(interval);
                try { controller.close(); } catch { }
            });
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
        },
    });
}
