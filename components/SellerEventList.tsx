"use client";

import { useUser } from "@clerk/nextjs";
import { CalendarDays, Edit, Ticket, Ban, Banknote, InfoIcon } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import CancelEventButton from "./CancelEventButton";
import { useEffect, useState } from "react";
import { Event } from "@/lib/schema";
import { EventMetrics } from "@/lib/data/events";

type EventWithMetrics = Event & { metrics: EventMetrics };

export default function SellerEventList() {
  const { user } = useUser();
  const [events, setEvents] = useState<EventWithMetrics[] | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    fetch(`/api/events/seller?userId=${user.id}`)
      .then((r) => r.json())
      .then(setEvents)
      .catch(console.error);
  }, [user?.id]);

  if (!events) return null;

  const upcomingEvents = events.filter((e) => e.eventDate > Date.now());
  const pastEvents = events.filter((e) => e.eventDate <= Date.now());

  return (
    <div className="mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Upcoming Events</h2>
        <div className="grid grid-cols-1 gap-6">
          {upcomingEvents.map((event) => <SellerEventCard key={event.id} event={event} />)}
          {upcomingEvents.length === 0 && <p className="text-gray-500">No upcoming events</p>}
        </div>
      </div>

      {pastEvents.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Past Events</h2>
          <div className="grid grid-cols-1 gap-6">
            {pastEvents.map((event) => <SellerEventCard key={event.id} event={event} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function SellerEventCard({ event }: { event: EventWithMetrics }) {
  const isPastEvent = event.eventDate < Date.now();

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${event.isCancelled ? "border-red-200" : "border-gray-200"} overflow-hidden`}>
      <div className="p-6">
        <div className="flex items-start gap-6">
          {event.imageUrl && (
            <div className="relative w-40 h-40 rounded-lg overflow-hidden shrink-0">
              <Image src={event.imageUrl} alt={event.name} fill className="object-cover" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{event.name}</h3>
                <p className="mt-1 text-gray-500">{event.description}</p>
                {event.isCancelled && (
                  <div className="mt-2 flex items-center gap-2 text-red-600">
                    <Ban className="w-4 h-4" />
                    <span className="text-sm font-medium">Event Cancelled &amp; Refunded</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!isPastEvent && !event.isCancelled && (
                  <>
                    <Link href={`/seller/events/${event.id}/edit`} className="shrink-0 flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                      <Edit className="w-4 h-4" />Edit
                    </Link>
                    <CancelEventButton eventId={event.id} />
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 text-gray-600 mb-1">
                  <Ticket className="w-4 h-4" />
                  <span className="text-sm font-medium">{event.isCancelled ? "Tickets Refunded" : "Tickets Sold"}</span>
                </div>
                <p className="text-2xl font-semibold text-gray-900">
                  {event.isCancelled ? (
                    <>{event.metrics.refundedTickets}<span className="text-sm text-gray-500 font-normal"> refunded</span></>
                  ) : (
                    <>{event.metrics.soldTickets}<span className="text-sm text-gray-500 font-normal">/{event.totalTickets}</span></>
                  )}
                </p>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 text-gray-600 mb-1">
                  <Banknote className="w-4 h-4" />
                  <span className="text-sm font-medium">{event.isCancelled ? "Amount Refunded" : "Revenue"}</span>
                </div>
                <p className="text-2xl font-semibold text-gray-900">
                  £{(event.isCancelled ? event.metrics.refundedTickets * (event.price / 100) : event.metrics.revenue / 100).toFixed(2)}
                </p>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 text-gray-600 mb-1">
                  <CalendarDays className="w-4 h-4" />
                  <span className="text-sm font-medium">Date</span>
                </div>
                <p className="text-sm font-medium text-gray-900">{new Date(event.eventDate).toLocaleDateString()}</p>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 text-gray-600 mb-1">
                  <InfoIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">Status</span>
                </div>
                <p className="text-sm font-medium text-gray-900">
                  {event.isCancelled ? "Cancelled" : isPastEvent ? "Ended" : "Active"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
