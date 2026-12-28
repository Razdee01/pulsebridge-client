"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PAGE_SIZE = 10;

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface DonationRequestItem {
  _id: string;
  recipientName?: string;
  patientName?: string;
  hospitalName?: string;
  district: string;
  upazila?: string;
  bloodGroup: string;
  donationDate?: string;
  donationTime?: string;
  status: RequestStatus;
}

const STATUS_OPTIONS: Array<{ label: string; value: "all" | RequestStatus }> = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "inprogress" },
  { label: "Done", value: "done" },
  { label: "Canceled", value: "canceled" },
];

function getStatusClass(status: RequestStatus) {
  switch (status) {
    case "pending":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "inprogress":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "done":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

export default function MyDonationRequestsPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const isLoggedIn = Boolean(session?.user);

  const [requests, setRequests] = useState<DonationRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | RequestStatus>(
    "all",
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }

    let active = true;

    async function loadRequests() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          mine: "true", // remove or wire this on backend if not added yet
        });
        if (statusFilter !== "all") {
          params.set("status", statusFilter);
        }

        const res = await fetchWithJwt(
          `${API_URL}/api/requests?${params.toString()}`,
          {
            cache: "no-store",
          },
        );

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            json?.message || `Failed to load requests (${res.status})`,
          );
        }

        const list: DonationRequestItem[] = Array.isArray(json)
          ? json
          : (json?.requests ?? json?.data ?? []);

        const pages =
          json?.pagination?.totalPages ??
          json?.totalPages ??
          (list.length < PAGE_SIZE ? page : page + 1);

        if (active) {
          setRequests(list);
          setTotalPages(Math.max(1, pages));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load your requests.",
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
  }, [isLoggedIn, sessionLoading, router, page, statusFilter]);

  function handleFilterChange(value: "all" | RequestStatus) {
    setStatusFilter(value);
    setPage(1);
  }

  if (sessionLoading || !isLoggedIn) {
    return (
      <div className="py-10 text-sm text-slate-600">Checking session...</div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Donor Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            My Donation Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track and filter the blood donation requests you have posted.
          </p>
        </div>

        <Link
          href="/dashboard/create-donation-request"
          className={buttonVariants({
            className: "bg-rose-600 hover:bg-rose-700",
          })}
        >
          + Create Request
        </Link>
      </div>

      {/* Table Card */}
      <Card className="border-slate-200 shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg font-semibold text-slate-950">
            Requests
          </CardTitle>

          {/* Status Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {STATUS_OPTIONS.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className={active ? "bg-rose-600 hover:bg-rose-700" : ""}
                  onClick={() => handleFilterChange(opt.value)}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {loading && (
            <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
          )}

          {!loading && error && (
            <p className="text-sm text-rose-600" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && requests.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">
                No donation requests found
                {statusFilter !== "all" ? ` with status "${statusFilter}"` : ""}
                .
              </p>
              <Link
                href="/dashboard/create-donation-request"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "mt-3",
                })}
              >
                Create a request
              </Link>
            </div>
          )}

          {!loading && !error && requests.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Blood Group</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((req) => {
                      const dateTime = [req.donationDate, req.donationTime]
                        .filter(Boolean)
                        .join(" · ");

                      return (
                        <TableRow key={req._id}>
                          <TableCell className="font-medium text-slate-900">
                            {req.recipientName ||
                              req.patientName ||
                              "Unnamed recipient"}
                          </TableCell>
                          <TableCell className="text-slate-600">
                            {req.district}
                            {req.upazila ? `, ${req.upazila}` : ""}
                          </TableCell>
                          <TableCell className="text-slate-600">
                            {dateTime || "—"}
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold text-rose-600">
                              {req.bloodGroup}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`capitalize ${getStatusClass(req.status)}`}
                            >
                              {req.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Link
                              href={`/requests/${req._id}`}
                              className={buttonVariants({
                                variant: "ghost",
                                size: "sm",
                              })}
                            >
                              View
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
