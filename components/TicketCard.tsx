"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  MapPin,
  ArrowRight,
  Clock,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import Spinner from "./Spinner";
import { Event, Ticket as TicketType } from "@/lib/schema";

type TicketWithEvent = TicketType & { event: Event | null };

export default function TicketCard({ ticketId }: { ticketId: number }) {
  const [ticket, setTicket] = useState<TicketWithEvent | undefined>(undefined);

  useEffect(() => {
    fetch(`/api/tickets/${ticketId}`)
      .then((r) => r.json())
      .then(setTicket)
      .catch(console.error);
  }, [ticketId]);

  if (ticket === undefined || !ticket?.event) return <Spinner />;

  const isPastEvent = ticket.event.eventDate < Date.now();

  const statusColors = {
    valid: isPastEvent ? "bg-gray-50 text-gray-600 border-gray-200" : "bg-green-50 text-green-700 border-green-100",
    used: "bg-gray-50 text-gray-600 border-gray-200",
    refunded: "bg-red-50 text-red-700 border-red-100",
    cancelled: "bg-red-50 text-red-700 border-red-100",
  };

  const statusText = { valid: isPastEvent ? "Ended" : "Valid", used: "Used", refunded: "Refunded", cancelled: "Cancelled" };

  return (
    <Link href={`/tickets/${ticketId}`}
      className={`block bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-200 border ${ticket.event.isCancelled ? "border-red-200" : "border-gray-100"} overflow-hidden ${isPastEvent ? "opacity-75 hover:opacity-100" : ""}`}
    >
      <div className="p-5">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{ticket.event.name}</h3>
            <p className="text-sm text-gray-500 mt-1">Purchased on {new Date(ticket.purchasedAt).toLocaleDateString()}</p>
            {ticket.event.isCancelled && (
              <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />Event Cancelled
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${ticket.event.isCancelled ? "bg-red-50 text-red-700 border-red-100" : statusColors[ticket.status]}`}>
              {ticket.event.isCancelled ? "Cancelled" : statusText[ticket.status]}
            </span>
            {isPastEvent && !ticket.event.isCancelled && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Clock className="w-3 h-3" />Past Event
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center text-gray-600">
            <CalendarDays className={`w-4 h-4 mr-2 ${ticket.event.isCancelled ? "text-red-600" : ""}`} />
            <span className="text-sm">{new Date(ticket.event.eventDate).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center text-gray-600">
            <MapPin className={`w-4 h-4 mr-2 ${ticket.event.isCancelled ? "text-red-600" : ""}`} />
            <span className="text-sm">{ticket.event.location}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <span className={`font-medium ${ticket.event.isCancelled ? "text-red-600" : isPastEvent ? "text-gray-600" : "text-blue-600"}`}>
            £{(ticket.event.price / 100).toFixed(2)}
          </span>
          <span className="text-gray-600 flex items-center">
            View Ticket <ArrowRight className="w-4 h-4 ml-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}
