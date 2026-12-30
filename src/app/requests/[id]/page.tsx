"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";

type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface RequestDetail {
  _id: string;
  recipientName?: string;
  patientName?: string;
  requesterName?: string | null;
  requesterEmail?: string | null;
  hospitalName: string;
  addressLine?: string;
  district: string;
  upazila?: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  contactPhone?: string;
  message?: string;
  notes?: string;
  status: RequestStatus;
  donorProfileId?: string;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  inprogress: "In Progress",
  done: "Done",
  canceled: "Canceled",
};

const STATUS_ALIASES: Record<string, RequestStatus> = {
  pending: "pending",
  inprogress: "inprogress",
  in_progress: "inprogress",
  done: "done",
  fulfilled: "done",
  canceled: "canceled",
  cancelled: "canceled",
};

function normalizeStatus(
  value: unknown,
  fallback: RequestStatus = "pending",
): RequestStatus {
  if (typeof value !== "string") return fallback;
  const key = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return STATUS_ALIASES[key] ?? fallback;
}

function statusBadgeClasses(status: RequestStatus) {
  switch (status) {
    case "pending":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "inprogress":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "done":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export default function RequestDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: session, isPending: sessionLoading } = useSession();

  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [notFound, setNotFound] = useState(!id);
  const [error, setError] = useState<string | null>(null);

  const [donateOpen, setDonateOpen] = useState(false);
  const [donating, setDonating] = useState(false);
  const [donateError, setDonateError] = useState<string | null>(null);

  const isLoggedIn = Boolean(session?.user);
  const donorName = session?.user?.name ?? "";
  const donorEmail = session?.user?.email ?? "";

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }

    let active = true;

    async function loadRequest() {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const res = await fetchWithJwt(`${API_URL}/api/requests/${id}`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }
        if (res.status === 404) {
          if (active) setNotFound(true);
          return;
        }
        if (!res.ok) {
          throw new Error(`Failed to fetch request (${res.status})`);
        }

        const json = await res.json();
        const doc = json.data ?? json;
        if (active) {
          setRequest({
            ...doc,
            status: normalizeStatus(doc?.status),
          });
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof Error
              ? err.message
              : "Could not load this request.";
          setError(message);
          toast.error("Could not load request", { description: message });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (!id) return;

    loadRequest();

    return () => {
      active = false;
    };
  }, [id, isLoggedIn, sessionLoading, router]);

  async function handleConfirmDonation() {
    setDonating(true);
    setDonateError(null);
    try {
      const res = await fetchWithJwt(`${API_URL}/api/requests/${id}/donate`, {
        method: "PATCH",
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          json?.message || `Could not confirm donation (${res.status})`,
        );
      }

      const updated = json?.data ?? json;
      setRequest({
        ...updated,
        status: normalizeStatus(updated?.status, "inprogress"),
      });
      setDonateOpen(false);
      toast.success("Donation confirmed", {
        description: "You are now listed as the donor for this request.",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not confirm donation.";
      setDonateError(message);
      toast.error("Could not confirm donation", { description: message });
    } finally {
      setDonating(false);
    }
  }

  if (sessionLoading || !isLoggedIn) {
    return (
      <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] text-slate-900">
        <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-slate-600">
          Checking session...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] text-slate-900">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link
          href="/requests"
          className="inline-flex items-center text-sm font-semibold text-rose-600 hover:text-rose-700"
        >
          ← Back to requests
        </Link>

        {loading && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-xs">
            Loading request details...
          </div>
        )}

        {!loading && notFound && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
            <h1 className="text-xl font-bold text-slate-900">
              Request not found
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              This donation request may have been removed.
            </p>
            <Link
              href="/requests"
              className="mt-5 inline-flex rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Back to requests
            </Link>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {!loading && !notFound && !error && request && (
          <article className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex h-12 min-w-12 items-center justify-center rounded-xl bg-rose-600 px-3 text-lg font-bold text-white">
                  {request.bloodGroup}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClasses(
                    request.status,
                  )}`}
                >
                  {STATUS_LABELS[request.status] ?? request.status}
                </span>
              </div>

              <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-rose-600">
                Recipient
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {request.recipientName ||
                  request.patientName ||
                  "Unnamed recipient"}
              </h1>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <dl className="grid gap-4 sm:grid-cols-2">
                {(request.requesterName || request.requesterEmail) && (
                  <>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Requester Name
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-900">
                        {request.requesterName || "Not provided"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Requester Email
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-900">
                        {request.requesterEmail || "Not provided"}
                      </dd>
                    </div>
                  </>
                )}
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Hospital
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {request.hospitalName}
                  </dd>
                </div>
                {request.addressLine && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Full Address
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900">
                      {request.addressLine}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    District
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {request.district}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Upazila
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {request.upazila || "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Blood Group
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {request.bloodGroup}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Donation Date
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {request.donationDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Donation Time
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {request.donationTime}
                  </dd>
                </div>
                {request.contactPhone && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Contact Phone
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900">
                      {request.contactPhone}
                    </dd>
                  </div>
                )}
              </dl>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Request Message
                </h2>
                <p className="mt-2 whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {request.message ||
                    request.notes ||
                    "No additional details provided."}
                </p>
              </div>

              {(request.donorName ||
                request.donorEmail ||
                request.status === "inprogress" ||
                request.status === "done") && (
                <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                    Donor Information
                  </h2>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Donor Name
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-slate-900">
                        {request.donorName || "Not provided"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Donor Email
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-slate-900">
                        {request.donorEmail || "Not provided"}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {request.status === "pending" && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDonateError(null);
                      setDonateOpen(true);
                    }}
                    className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
                  >
                    Donate
                  </button>
                </div>
              )}
            </div>
          </article>
        )}
      </div>

      {donateOpen && request && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="donate-modal-title"
              className="text-lg font-bold text-slate-950"
            >
              Confirm Donation
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              You are committing to donate for{" "}
              {request.recipientName || request.patientName || "this patient"}{" "}
              at {request.hospitalName}.
            </p>

            {donateError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                {donateError}
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="donor-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Donor Name
                </label>
                <input
                  id="donor-name"
                  type="text"
                  readOnly
                  value={donorName}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="donor-email"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Donor Email
                </label>
                <input
                  id="donor-email"
                  type="email"
                  readOnly
                  value={donorEmail}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDonateOpen(false)}
                disabled={donating}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDonation}
                disabled={donating}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {donating ? "Confirming..." : "Confirm Donation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
