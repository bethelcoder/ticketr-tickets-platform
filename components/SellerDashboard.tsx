"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SellerProfile } from "@/lib/schema";
import { CalendarDays, CheckCircle, AlertTriangle, Clock, Plus, Banknote } from "lucide-react";
import Spinner from "./Spinner";

type SellerStats = {
  totalEvents: number;
  ticketsSold: number;
  revenueHeld: number;
  pendingPayouts: number;
};

function VerificationBadge({ status }: { status: SellerProfile["verificationStatus"] | null }) {
  if (!status || status === "not_submitted") {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <Banknote className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-blue-900">Set up banking details</p>
          <p className="text-sm text-blue-700 mt-1">
            Submit your identity and banking details so we can pay you out after your events.
          </p>
          <Link href="/seller/verify" className="inline-block mt-3 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            Complete Banking Profile →
          </Link>
        </div>
      </div>
    );
  }
  if (status === "pending") {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
        <Clock className="w-5 h-5 text-amber-600 shrink-0" />
        <div>
          <p className="font-semibold text-amber-900">Banking profile under review</p>
          <p className="text-sm text-amber-700">We&apos;re verifying your details. This usually takes 1–2 business days.</p>
        </div>
        <Link href="/seller/verify" className="ml-auto text-sm text-amber-700 underline hover:text-amber-900">Update</Link>
      </div>
    );
  }
  if (status === "verified") {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
        <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
        <div>
          <p className="font-semibold text-green-900">Banking profile verified</p>
          <p className="text-sm text-green-700">Your payouts will be processed on each event day after check-in.</p>
        </div>
        <Link href="/seller/verify" className="ml-auto text-sm text-green-700 underline hover:text-green-900">Update</Link>
      </div>
    );
  }
  // rejected
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-red-900">Verification declined</p>
        <p className="text-sm text-red-700">Please resubmit your banking details to receive payouts.</p>
        <Link href="/seller/verify" className="inline-block mt-2 text-sm text-red-700 underline hover:text-red-900">Resubmit →</Link>
      </div>
    </div>
  );
}

export default function SellerDashboard() {
  const { user } = useUser();
  const [profile, setProfile] = useState<SellerProfile | null | undefined>(undefined);
  const [stats, setStats] = useState<SellerStats | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    // Fetch seller profile
    fetch(`/api/seller/profile?userId=${user.id}`)
      .then((r) => r.json())
      .then((data) => setProfile(data ?? null))
      .catch(() => setProfile(null));

    // Fetch seller events to compute summary stats
    fetch(`/api/events/seller?userId=${user.id}`)
      .then((r) => r.json())
      .then((events: Array<{ metrics: { soldTickets: number; revenue: number }; isCancelled: boolean | null }>) => {
        const totalEvents = events.length;
        const ticketsSold = events.reduce((s, e) => s + (e.metrics?.soldTickets ?? 0), 0);
        const revenueHeld = events
          .filter((e) => !e.isCancelled)
          .reduce((s, e) => s + (e.metrics?.revenue ?? 0), 0);
        setStats({ totalEvents, ticketsSold, revenueHeld, pendingPayouts: 0 });
      })
      .catch(console.error);
  }, [user?.id]);

  if (profile === undefined) return <Spinner />;

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-xl px-6 py-8 text-white">
        <h1 className="text-2xl font-bold">Seller Dashboard</h1>
        <p className="text-blue-100 mt-1">
          Welcome back{user?.firstName ? `, ${user.firstName}` : ""}! Manage your events and track your earnings.
        </p>
      </div>

      {/* Verification Banner */}
      <VerificationBadge status={profile?.verificationStatus ?? null} />

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/seller/new-event"
          className="flex items-center gap-3 bg-blue-600 text-white px-6 py-4 rounded-xl hover:bg-blue-700 transition-colors shadow-md"
        >
          <Plus className="w-6 h-6" />
          <div>
            <p className="font-semibold">Sell Tickets</p>
            <p className="text-sm text-blue-100">Create a new event</p>
          </div>
        </Link>
        <Link
          href="/seller/events"
          className="flex items-center gap-3 bg-white border border-gray-200 text-gray-700 px-6 py-4 rounded-xl hover:bg-gray-50 transition-colors shadow-sm"
        >
          <CalendarDays className="w-6 h-6 text-blue-600" />
          <div>
            <p className="font-semibold">My Events</p>
            <p className="text-sm text-gray-500">View sales & metrics</p>
          </div>
        </Link>
      </div>

      {/* Platform info */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="font-semibold text-gray-800">How it works</h3>
        <ul className="space-y-2 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="text-blue-500 font-bold">1.</span>
            Create your event and set a ticket price (or make it free).
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 font-bold">2.</span>
            Buyers purchase tickets — a <strong>R5 service fee</strong> is added per ticket (paid by the buyer).
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 font-bold">3.</span>
            Ticket revenue is <strong>held by the platform</strong> until your event day.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 font-bold">4.</span>
            After check-in on event day, we process your payout — <strong>95% of ticket revenue</strong> goes to your account.
          </li>
        </ul>
      </div>

      {/* Stats summary */}
      {stats && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Events", value: String(stats.totalEvents) },
            { label: "Tickets Sold", value: String(stats.ticketsSold) },
            { label: "Revenue Held", value: `R${(stats.revenueHeld / 100).toFixed(2)}` },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
