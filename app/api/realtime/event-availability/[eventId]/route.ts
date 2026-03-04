import { getEventAvailability } from "@/lib/data/events";

export const dynamic = "force-dynamic";

export async function GET(
    req: Request,
    { params }: { params: Promise<{ eventId: string }> }
) {
    const { eventId } = await params;
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const send = async () => {
                if (req.signal.aborted) return;
                try {
                    const availability = await getEventAvailability(Number(eventId));
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(availability)}\n\n`));
                } catch {
                    // ignore
                }
            };

            await send();
            const interval = setInterval(send, 5000);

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
