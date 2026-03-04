import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Ticket from "@/components/Ticket";
import { getUserTickets } from "@/lib/data/tickets";

async function TicketSuccess() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const result = await getUserTickets(userId);
  const latestTicket = result[result.length - 1]?.ticket;

  if (!latestTicket) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Ticket Purchase Successful!
          </h1>
          <p className="mt-2 text-gray-600">
            Your ticket has been confirmed and is ready to use
          </p>
        </div>

        <Ticket ticketId={latestTicket.id} />
      </div>
    </div>
  );
}

export default TicketSuccess;
