"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SellerProfile } from "@/lib/schema";
import { CheckCircle, Clock, AlertTriangle, Banknote } from "lucide-react";
import Spinner from "@/components/Spinner";

const SA_BANKS = [
    "ABSA", "Capitec Bank", "FNB (First National Bank)", "Nedbank",
    "Standard Bank", "TymeBank", "African Bank", "Investec",
];

const ACCOUNT_TYPES = [
    { value: "cheque", label: "Cheque Account" },
    { value: "savings", label: "Savings Account" },
    { value: "current", label: "Current Account" },
];

function StatusBanner({ profile }: { profile: SellerProfile | null }) {
    if (!profile) return null;
    const statusConfig = {
        pending: { icon: Clock, color: "amber", title: "Under Review", message: "We're verifying your details. This typically takes 1–2 business days." },
        verified: { icon: CheckCircle, color: "green", title: "Verified ✓", message: "Your banking details are confirmed. Payouts will be processed on your event days." },
        rejected: { icon: AlertTriangle, color: "red", title: "Verification Declined", message: profile.rejectionReason ?? "Please update and resubmit your details." },
        not_submitted: null,
    };
    const cfg = statusConfig[profile.verificationStatus];
    if (!cfg) return null;
    const Icon = cfg.icon;
    return (
        <div className={`flex items-start gap-3 p-4 rounded-xl border bg-${cfg.color}-50 border-${cfg.color}-200 mb-6`}>
            <Icon className={`w-5 h-5 text-${cfg.color}-600 shrink-0 mt-0.5`} />
            <div>
                <p className={`font-semibold text-${cfg.color}-900`}>{cfg.title}</p>
                <p className={`text-sm text-${cfg.color}-700 mt-0.5`}>{cfg.message}</p>
            </div>
        </div>
    );
}

export default function SellerVerifyPage() {
    const { user } = useUser();
    const router = useRouter();
    const [profile, setProfile] = useState<SellerProfile | null | undefined>(undefined);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const [form, setForm] = useState({
        fullName: "",
        idNumber: "",
        bankName: "",
        accountNumber: "",
        accountType: "cheque" as "cheque" | "savings" | "current",
    });

    useEffect(() => {
        if (!user?.id) return;
        fetch(`/api/seller/profile?userId=${user.id}`)
            .then((r) => r.json())
            .then((data) => {
                setProfile(data ?? null);
                if (data) {
                    setForm({
                        fullName: data.fullName,
                        idNumber: data.idNumber,
                        bankName: data.bankName,
                        accountNumber: data.accountNumber,
                        accountType: data.accountType,
                    });
                }
            })
            .catch(() => setProfile(null));
    }, [user?.id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);
        startTransition(async () => {
            const res = await fetch("/api/seller/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) { setError(data.error ?? "Submission failed. Please try again."); return; }
            setProfile(data);
            setSuccess(true);
            setTimeout(() => router.push("/seller"), 2000);
        });
    };

    if (profile === undefined) return <div className="flex justify-center mt-24"><Spinner /></div>;

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4">
            <div className="max-w-xl mx-auto">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-8 text-white flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                            <Banknote className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Banking &amp; Identity Verification</h1>
                            <p className="text-blue-100 text-sm mt-0.5">Required to receive payouts from ticket sales</p>
                        </div>
                    </div>

                    <div className="p-6">
                        <StatusBanner profile={profile} />

                        {success && (
                            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm font-medium">
                                ✓ Details submitted! Redirecting to dashboard…
                            </div>
                        )}
                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                                {error}
                            </div>
                        )}

                        {/* Info note */}
                        <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-700">
                            <strong>Why we need this:</strong> Your details are used solely to process payouts after your events. We take <strong>5% platform commission</strong> — the rest goes directly to your bank account. You can still create events while verification is pending.
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Legal Name</label>
                                <input
                                    type="text"
                                    required
                                    value={form.fullName}
                                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="As it appears on your ID document"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">South African ID Number</label>
                                <input
                                    type="text"
                                    required
                                    maxLength={13}
                                    pattern="\d{13}"
                                    value={form.idNumber}
                                    onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value.replace(/\D/g, "") }))}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="13-digit ID number"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
                                <select
                                    required
                                    value={form.bankName}
                                    onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">Select your bank</option>
                                    {SA_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.accountNumber}
                                        onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value.replace(/\D/g, "") }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="Account number"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Type</label>
                                    <select
                                        value={form.accountType}
                                        onChange={(e) => setForm((f) => ({ ...f, accountType: e.target.value as typeof form.accountType }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        {ACCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                    </select>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isPending}
                                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                                {isPending ? "Submitting…" : profile ? "Update Details" : "Submit for Verification"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
