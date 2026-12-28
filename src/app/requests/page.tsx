"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface BloodRequest {
  _id: string;
  recipientName?: string;
  patientName?: string;
  bloodGroup: BloodGroup;
  hospitalName: string;
  district: string;
  upazila?: string;
  donationDate?: string;
  donationTime?: string;
  status: RequestStatus;
  message?: string;
  notes?: string;
}

const BLOOD_GROUPS: BloodGroup[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PAGE_SIZE = 10;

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

export default function RequestsPage() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [bloodGroup, setBloodGroup] = useState<string>("ALL");
  const [status, setStatus] = useState<string>("pending");
  const [district, setDistrict] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        if (bloodGroup !== "ALL") params.set("bloodGroup", bloodGroup);
        if (status !== "ALL") params.set("status", status);
        if (district.trim()) params.set("district", district.trim());

        const res = await fetch(
          `${API_URL}/api/requests?${params.toString()}`,
          {
            credentials: "include",
            cache: "no-store",
          },
        );

        if (res.status === 401) {
          // Keep the public feed usable even if the list endpoint rejects
          // an unauthenticated request.
          const publicRes = await fetch(`${API_URL}/api/requests/public`, {
            cache: "no-store",
          });
          if (!publicRes.ok) {
            throw new Error(
              `Failed to fetch public requests (${publicRes.status})`,
            );
          }
          const publicJson = await publicRes.json();
          const publicList = Array.isArray(publicJson)
            ? publicJson
            : (publicJson.data ?? []);
          if (!active) return;
          setRequests(publicList);
          setTotalPages(1);
          return;
        }

        if (!res.ok) {
          throw new Error(`Failed to fetch requests (${res.status})`);
        }

        const data = await res.json();
        const list = Array.isArray(data)
          ? data
          : (data.requests ?? data.data ?? []);
        if (!active) return;
        setRequests(list);
        setTotalPages(
          data.pagination?.totalPages > 0 ? data.pagination.totalPages : 1,
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load blood requests.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRequests();
    return () => {
      active = false;
    };
  }, [page, bloodGroup, status, district]);

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
              Live Dispatch Board
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
              Blood Requests
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pending hospital blood appeals ready for donors.
            </p>
          </div>
          <Link
            href="/dashboard/create-donation-request"
            className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            + Post Request
          </Link>
        </div>

        {/* Filters */}
        <section className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
          <div>
            <label
              htmlFor="filter-blood"
              className="block text-xs font-semibold uppercase text-slate-500"
            >
              Blood Group
            </label>
            <select
              id="filter-blood"
              value={bloodGroup}
              onChange={(e) => {
                setBloodGroup(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-500"
            >
              <option value="ALL">All groups</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-semibold uppercase text-slate-500"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-500"
            >
              <option value="pending">Pending</option>
              <option value="ALL">All statuses</option>
              <option value="inprogress">In Progress</option>
              <option value="done">Done</option>
              <option value="canceled">Canceled</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="filter-district"
              className="block text-xs font-semibold uppercase text-slate-500"
            >
              District / Upazila / Hospital
            </label>
            <input
              id="filter-district"
              type="text"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. Dhaka, Shahbagh, Square"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-rose-500"
            />
          </div>
        </section>

        {/* States */}
        {loading && (
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {!loading && !error && requests.length === 0 && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No matching requests
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing a filter or seed documents in{" "}
              <code className="text-slate-800">
                pulsebridge.donationrequests
              </code>
              .
            </p>
          </div>
        )}

        {!loading && !error && requests.length > 0 && (
          <section className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {requests.map((req) => (
              <article
                key={req._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-rose-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-11 min-w-11 items-center justify-center rounded-xl bg-rose-600 px-2.5 text-base font-bold text-white">
                      {req.bloodGroup}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClasses(
                        req.status,
                      )}`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-bold text-slate-950">
                    {req.recipientName ?? req.patientName ?? "Blood request"}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {req.hospitalName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {req.district}
                    {req.upazila ? `, ${req.upazila}` : ""}
                  </p>

                  {(req.message ?? req.notes) && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {req.message ?? req.notes}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="text-xs font-medium text-slate-500">
                    {req.donationDate ?? "Date TBD"}
                    {req.donationTime ? ` · ${req.donationTime}` : ""}
                  </span>
                  <Link
                    href={`/requests/${req._id}`}
                    className="text-sm font-semibold text-rose-600 hover:text-rose-700"
                  >
                    View details →
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        {!loading && !error && requests.length > 0 && (
          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm text-slate-600">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
