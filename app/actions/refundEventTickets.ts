"use server";

import { getEventById, cancelEvent } from "@/lib/data/events";
import { getValidTicketsForEvent, updateTicketStatus } from "@/lib/data/tickets";

/**
 * Cancels an event and marks all valid tickets as refunded.
 *
 * NOTE: PayFast does not support server-initiated refunds via API.
 * Actual bank refunds must be processed manually through the PayFast
 * merchant dashboard (https://www.payfast.co.za/merchant/dashboard).
 * This function marks tickets as refunded in the database, which serves
 * as the internal record. The platform admin is responsible for issuing
 * the actual refunds to buyers.
 */
export async function refundEventTickets(eventId: number) {
  // Get event details
  const event = await getEventById(eventId);
  if (!event) throw new Error("Event not found");

  // Get all valid tickets for this event
  const tickets = await getValidTicketsForEvent(eventId);

  // Mark all tickets as refunded in the database
  const results = await Promise.allSettled(
    tickets.map(async (ticket) => {
      try {
        await updateTicketStatus(ticket.id, "refunded");
        return { success: true, ticketId: ticket.id };
      } catch (err) {
        console.error(`Failed to mark ticket ${ticket.id} as refunded:`, err);
        return { success: false, ticketId: ticket.id, error: err };
      }
    })
  );

  // Check if all DB updates were successful
  const allSuccessful = results.every(
    (result) => result.status === "fulfilled" && result.value.success
  );

  if (!allSuccessful) {
    throw new Error(
      "Some ticket refund records failed to update. Please check the logs."
    );
  }

  // Cancel the event
  await cancelEvent(eventId);

  console.log(
    `Event ${eventId} cancelled and ${tickets.length} ticket(s) marked as refunded. ` +
    `Manual refunds must be processed via the PayFast merchant dashboard.`
  );

  return { success: true, refundedCount: tickets.length };
}
