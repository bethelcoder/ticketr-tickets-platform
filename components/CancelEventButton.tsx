"use client";

import { useState } from "react";
import { Ban } from "lucide-react";
import { refundEventTickets } from "@/app/actions/refundEventTickets";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

export default function CancelEventButton({ eventId }: { eventId: number }) {
  const [isCancelling, setIsCancelling] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleCancel = async () => {
    if (
      !confirm(
        "Are you sure you want to cancel this event? All tickets will be refunded and the event will be cancelled permanently."
      )
    ) {
      return;
    }

    setIsCancelling(true);
    try {
      await refundEventTickets(eventId);
      toast({
        title: "Event cancelled",
        description: "All tickets have been refunded successfully.",
      });
      router.push("/seller/events");
    } catch (err) {
      console.error("Failed to cancel event:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to cancel event. Please try again.",
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <button
      onClick={handleCancel}
      disabled={isCancelling}
      className="flex items-center gap-2 px-4 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
    >
      <Ban className="w-4 h-4" />
      <span>{isCancelling ? "Processing..." : "Cancel Event"}</span>
    </button>
  );
}
