"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client"; // adjust if your auth-client path differs

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

const DISTRICTS = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Cumilla",
  "Gazipur",
  "Narayanganj",
  "Dinajpur",
  "Jashore",
  "Bogura",
  "Cox's Bazar",
  "Noakhali",
];

export default function CreateDonationRequestPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [recipientName, setRecipientName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [upazila, setUpazila] = useState("");
  const [bloodGroup, setBloodGroup] = useState<string>("O+");
  const [donationDate, setDonationDate] = useState("");
  const [donationTime, setDonationTime] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          hospitalName: hospitalName.trim(),
          district: district.trim(),
          upazila: upazila.trim(),
          bloodGroup,
          donationDate,
          donationTime,
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          data?.message || `Failed to create request (${res.status})`,
        );
      }

      setSuccess("Donation request created successfully!");
      setTimeout(() => {
        router.push("/requests");
      }, 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  if (isPending || !session?.user) {
    return (
      <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] px-4 py-12">
        <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
              Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
              Create Donation Request
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Fill out the patient and hospital details below to publish a blood
              appeal.
            </p>
          </div>

          <Link
            href="/requests"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Requests
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          {/* Read-only requester info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Requester Name
              </label>
              <input
                type="text"
                value={session.user.name || ""}
                readOnly
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Requester Email
              </label>
              <input
                type="email"
                value={session.user.email || ""}
                readOnly
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 outline-none"
              />
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Patient & Blood Group */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="recipientName"
                className="block text-xs font-semibold uppercase text-slate-500"
              >
                Recipient Name
              </label>
              <input
                id="recipientName"
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Rafiqul Islam"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label
                htmlFor="bloodGroup"
                className="block text-xs font-semibold uppercase text-slate-500"
              >
                Blood Group
              </label>
              <select
                id="bloodGroup"
                required
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Hospital & Location */}
          <div>
            <label
              htmlFor="hospitalName"
              className="block text-xs font-semibold uppercase text-slate-500"
            >
              Hospital Name
            </label>
            <input
              id="hospitalName"
              type="text"
              required
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              placeholder="e.g. Dhaka Medical College Hospital"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="district"
                className="block text-xs font-semibold uppercase text-slate-500"
              >
                District
              </label>
              <select
                id="district"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="upazila"
                className="block text-xs font-semibold uppercase text-slate-500"
              >
                Upazila
              </label>
              <input
                id="upazila"
                type="text"
                required
                value={upazila}
                onChange={(e) => setUpazila(e.target.value)}
                placeholder="e.g. Shahbagh"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="donationDate"
                className="block text-xs font-semibold uppercase text-slate-500"
              >
                Donation Date
              </label>
              <input
                id="donationDate"
                type="date"
                required
                value={donationDate}
                onChange={(e) => setDonationDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label
                htmlFor="donationTime"
                className="block text-xs font-semibold uppercase text-slate-500"
              >
                Donation Time
              </label>
              <input
                id="donationTime"
                type="time"
                required
                value={donationTime}
                onChange={(e) => setDonationTime(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {/* Message */}
          <div>
            <label
              htmlFor="message"
              className="block text-xs font-semibold uppercase text-slate-500"
            >
              Request Message
            </label>
            <textarea
              id="message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share ward number, urgency, or contact notes for the donor."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/requests"
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Request"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
