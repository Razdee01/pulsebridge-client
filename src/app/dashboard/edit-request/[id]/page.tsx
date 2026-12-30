"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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

export default function EditDonationRequestPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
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

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upazilaOptions = getUpazilasForDistrict(district);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }
    if (!id) return;

    let active = true;

    async function loadRequest() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchWithJwt(`${API_URL}/api/requests/${id}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(json?.message || `Failed to load request (${res.status})`);
        }
        const doc = json?.data ?? json;
        if (!active) return;
        setRecipientName(doc.recipientName ?? doc.patientName ?? "");
        setHospitalName(doc.hospitalName ?? "");
        setAddressLine(doc.addressLine ?? "");
        setDistrict(doc.district ?? "");
        setUpazila(doc.upazila ?? "");
        setBloodGroup(doc.bloodGroup ?? "O+");
        setDonationDate(doc.donationDate ?? "");
        setDonationTime(doc.donationTime ?? "");
        setContactPhone(doc.contactPhone ?? "");
        setMessage(doc.message ?? doc.notes ?? "");
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load request.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRequest();
    return () => {
      active = false;
    };
  }, [id, isLoggedIn, sessionLoading, router]);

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
      toast.error("Request not updated", { description: validationMessage });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchWithJwt(`${API_URL}/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          hospitalName: hospitalName.trim(),
          addressLine: addressLine.trim(),
          district: district.trim(),
          upazila: upazila.trim(),
          bloodGroup,
          donationDate,
          donationTime,
          contactPhone: contactPhone.trim() || undefined,
          message: message.trim(),
        }),
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          formatFieldErrors(json) ||
            json?.message ||
            `Failed to update request (${res.status})`,
        );
      }
      toast.success("Request updated", {
        description: "Your changes have been saved.",
      });
      router.push("/dashboard/my-donation-requests");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update request.";
      setError(msg);
      toast.error("Could not update request", { description: msg });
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
            Edit Donation Request
          </h1>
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
          {loading ? (
            <div className="h-60 animate-pulse rounded-lg bg-slate-100" />
          ) : (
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
                  <Label htmlFor="editRequesterName">Requester Name</Label>
                  <Input
                    id="editRequesterName"
                    value={requesterName}
                    readOnly
                    className="bg-slate-50 text-slate-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editRequesterEmail">Requester Email</Label>
                  <Input
                    id="editRequesterEmail"
                    type="email"
                    value={requesterEmail}
                    readOnly
                    className="bg-slate-50 text-slate-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editRecipientName">Recipient Name *</Label>
                  <Input
                    id="editRecipientName"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editBloodGroup">Blood Group *</Label>
                  <select
                    id="editBloodGroup"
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
                  <Label htmlFor="editHospitalName">Hospital Name *</Label>
                  <Input
                    id="editHospitalName"
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editAddressLine">Full Address Line *</Label>
                  <Input
                    id="editAddressLine"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editDistrict">Recipient District *</Label>
                  <select
                    id="editDistrict"
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setUpazila("");
                    }}
                    required
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
                  >
                    <option value="">Select district</option>
                    {district &&
                      !BD_DISTRICT_NAMES.includes(district) && (
                        <option value={district}>{district}</option>
                      )}
                    {BD_DISTRICT_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editUpazila">
                    Recipient Upazila / Thana *
                  </Label>
                  <select
                    id="editUpazila"
                    value={upazila}
                    onChange={(e) => setUpazila(e.target.value)}
                    disabled={!district}
                    required
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500 disabled:bg-slate-50 disabled:text-slate-500"
                  >
                    <option value="">Select upazila</option>
                    {upazila &&
                      !upazilaOptions.includes(upazila) && (
                        <option value={upazila}>{upazila}</option>
                      )}
                    {upazilaOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editDonationDate">Donation Date *</Label>
                  <Input
                    id="editDonationDate"
                    type="date"
                    value={donationDate}
                    onChange={(e) => setDonationDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editDonationTime">Donation Time *</Label>
                  <Input
                    id="editDonationTime"
                    type="time"
                    value={donationTime}
                    onChange={(e) => setDonationTime(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editContactPhone">Contact Phone</Label>
                  <Input
                    id="editContactPhone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editMessage">Request Message *</Label>
                  <textarea
                    id="editMessage"
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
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
                  {submitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
