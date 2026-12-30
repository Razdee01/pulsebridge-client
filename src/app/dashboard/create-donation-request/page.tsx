"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";
import {
  BD_DISTRICT_NAMES,
  getUpazilasForDistrict,
} from "@/lib/bd-locations";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

function formatFieldErrors(json: unknown): string {
  if (!json || typeof json !== "object" || !("errors" in json)) return "";
  const errors = (json as { errors?: unknown }).errors;
  if (!errors || typeof errors !== "object") return "";

  return Object.values(errors as Record<string, unknown>)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter(
      (value): value is string =>
        typeof value === "string" && value.trim().length > 0,
    )
    .join(" ");
}

export default function CreateDonationRequestPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const isLoggedIn = Boolean(session?.user);
  const requesterName = session?.user?.name ?? "";
  const requesterEmail = session?.user?.email ?? "";

  const [recipientName, setRecipientName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [bloodGroup, setBloodGroup] = useState<string>("O+");
  const [donationDate, setDonationDate] = useState("");
  const [donationTime, setDonationTime] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upazilaOptions = getUpazilasForDistrict(district);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
    }
  }, [sessionLoading, isLoggedIn, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (
      !recipientName.trim() ||
      !hospitalName.trim() ||
      !addressLine.trim() ||
      !district.trim() ||
      !upazila.trim() ||
      !donationDate ||
      !donationTime ||
      !message.trim()
    ) {
      const validationMessage = "Please fill in all required fields.";
      setError(validationMessage);
      toast.error("Request not created", { description: validationMessage });
      return;
    }

    if (message.trim().length < 5) {
      const validationMessage =
        "Request message must be at least 5 characters.";
      setError(validationMessage);
      toast.error("Request not created", { description: validationMessage });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        recipientName: recipientName.trim(),
        hospitalName: hospitalName.trim(),
        addressLine: addressLine.trim(),
        district: district.trim(),
        upazila: upazila.trim() || undefined,
        bloodGroup,
        donationDate,
        donationTime,
        contactPhone: contactPhone.trim() || undefined,
        message: message.trim(),
      };

      const res = await fetchWithJwt(`${API_URL}/api/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const fieldErrors = formatFieldErrors(json);
        throw new Error(
          fieldErrors ||
            json?.message ||
            `Failed to create request (${res.status})`,
        );
      }

      toast.success("Donation request created", {
        description: "Your request is now visible to donors.",
      });
      router.push("/dashboard/my-donation-requests");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not create request.";
      setError(message);
      toast.error("Could not create request", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  if (sessionLoading || !isLoggedIn) {
    return (
      <div className="py-10 text-sm text-slate-600">Checking session...</div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Create Donation Request
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Post a new blood donation request for donors and coordinators.
          </p>
        </div>

        <Link
          href="/dashboard/my-donation-requests"
          className={buttonVariants({ variant: "outline" })}
        >
          Back to My Requests
        </Link>
      </div>

      <Card className="border-slate-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-950">
            Request Details
          </CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="requesterName">Requester Name</Label>
                <Input
                  id="requesterName"
                  value={requesterName}
                  readOnly
                  className="bg-slate-50 text-slate-600"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="requesterEmail">Requester Email</Label>
                <Input
                  id="requesterEmail"
                  type="email"
                  value={requesterEmail}
                  readOnly
                  className="bg-slate-50 text-slate-600"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="recipientName">Recipient Name *</Label>
                <Input
                  id="recipientName"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Patient full name"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bloodGroup">Blood Group *</Label>
                <select
                  id="bloodGroup"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
                >
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="hospitalName">Hospital Name *</Label>
                <Input
                  id="hospitalName"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g. Dhaka Medical College Hospital"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="addressLine">Full Address Line *</Label>
                <Input
                  id="addressLine"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="e.g. Zahir Raihan Rd, Dhaka"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="district">Recipient District *</Label>
                <select
                  id="district"
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setUpazila("");
                  }}
                  required
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
                >
                  <option value="">Select district</option>
                  {BD_DISTRICT_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upazila">Recipient Upazila / Thana *</Label>
                <select
                  id="upazila"
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  disabled={!district}
                  required
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  <option value="">
                    {district ? "Select upazila" : "Select district first"}
                  </option>
                  {upazilaOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="donationDate">Donation Date *</Label>
                <Input
                  id="donationDate"
                  type="date"
                  value={donationDate}
                  onChange={(e) => setDonationDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="donationTime">Donation Time *</Label>
                <Input
                  id="donationTime"
                  type="time"
                  value={donationTime}
                  onChange={(e) => setDonationTime(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="contactPhone">Contact Phone</Label>
                <Input
                  id="contactPhone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g. 017XXXXXXXX"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="message">Request Message *</Label>
                <textarea
                  id="message"
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Explain why blood is needed and any urgent instructions"
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Link
                href="/dashboard/my-donation-requests"
                className={buttonVariants({ variant: "outline" })}
              >
                Cancel
              </Link>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-rose-600 hover:bg-rose-700"
              >
                {submitting ? "Submitting..." : "Create Request"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
