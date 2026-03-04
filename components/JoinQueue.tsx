"use client";

import { useEffect, useState } from "react";
import { WAITING_LIST_STATUS } from "@/lib/constants";
import Spinner from "./Spinner";
import { Clock, OctagonXIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type QueuePosition = {
  id: number;
  status: string;
  offerExpiresAt: number | null;
  position: number;
} | null;

type Availability = {
  totalTickets: number;
  purchasedCount: number;
  activeOffers: number;
  isSoldOut: boolean;
} | null;

type Event = { userId: string; eventDate: number } | null;
type Ticket = { id: number } | null;

export default function JoinQueue({
  eventId,
  userId,
}: {
  eventId: number;
  userId: string;
}) {
  const { toast } = useToast();
  const [queuePosition, setQueuePosition] = useState<QueuePosition>(undefined as unknown as QueuePosition);
  const [userTicket, setUserTicket] = useState<Ticket>(undefined as unknown as Ticket);
  const [availability, setAvailability] = useState<Availability>(null);
  const [event, setEvent] = useState<Event>(null);
  const [isJoining, setIsJoining] = useState(false);

  // SSE queue position
  useEffect(() => {
    const source = new EventSource(
      `/api/realtime/queue-position?eventId=${eventId}&userId=${userId}`
    );
    source.onmessage = (e) => {
      try { setQueuePosition(JSON.parse(e.data)); } catch { }
    };
    source.onerror = () => { setQueuePosition(null); source.close(); };
    return () => source.close();
  }, [eventId, userId]);

  // SSE availability
  useEffect(() => {
    const source = new EventSource(`/api/realtime/event-availability/${eventId}`);
    source.onmessage = (e) => {
      try { setAvailability(JSON.parse(e.data)); } catch { }
    };
    source.onerror = () => source.close();
    return () => source.close();
  }, [eventId]);

  // Fetch event + user ticket
  useEffect(() => {
    fetch(`/api/events/${eventId}`).then((r) => r.json()).then(setEvent);
    fetch(`/api/tickets/0?eventId=${eventId}&userId=${userId}`)
      .then((r) => r.json())
      .then(setUserTicket)
      .catch(() => setUserTicket(null));
  }, [eventId, userId]);

  const handleJoinQueue = async () => {
    try {
      setIsJoining(true);
      const res = await fetch("/api/waiting-list/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const result = await res.json();
      if (!res.ok) {
        if (result.error?.includes("joined the waiting list too many times")) {
          toast({
            variant: "destructive",
            title: "Slow down there!",
            description: result.error,
            duration: 5000,
          });
        } else {
          throw new Error(result.error);
        }
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: "Failed to join queue. Please try again later.",
      });
    } finally {
      setIsJoining(false);
    }
  };

  if (queuePosition === undefined || availability === null || !event) {
    return <Spinner />;
  }

  if (userTicket) return null;

  const isPastEvent = event.eventDate < Date.now();
  const isEventOwner = userId === event.userId;

  return (
    <div>
      {(!queuePosition ||
        queuePosition.status === WAITING_LIST_STATUS.EXPIRED ||
        (queuePosition.status === WAITING_LIST_STATUS.OFFERED &&
          queuePosition.offerExpiresAt &&
          queuePosition.offerExpiresAt <= Date.now())) && (
          <>
            {isEventOwner ? (
              <div className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-gray-100 text-gray-700 rounded-lg">
                <OctagonXIcon className="w-5 h-5" />
                <span>You cannot buy a ticket for your own event</span>
              </div>
            ) : isPastEvent ? (
              <div className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-gray-100 text-gray-500 rounded-lg cursor-not-allowed">
                <Clock className="w-5 h-5" />
                <span>Event has ended</span>
              </div>
            ) : availability.purchasedCount >= availability.totalTickets ? (
              <div className="text-center p-4">
                <p className="text-lg font-semibold text-red-600">
                  Sorry, this event is sold out
                </p>
              </div>
            ) : (
              <button
                onClick={handleJoinQueue}
                disabled={isPastEvent || isEventOwner || isJoining}
                className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors duration-200 shadow-md flex items-center justify-center disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isJoining ? "Joining..." : "Buy Ticket"}
              </button>
            )}
          </>
        )}
    </div>
  );
}
