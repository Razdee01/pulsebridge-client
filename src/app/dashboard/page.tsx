"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Droplet, Users, Wallet } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type DashboardRole = "donor" | "volunteer" | "admin";
type RequestStatus = "pending" | "inprogress" | "done" | "canceled";

interface DonationRequestItem {
  _id: string;
  recipientName?: string;
  patientName?: string;
  hospitalName: string;
  district: string;
  upazila?: string;
  bloodGroup: string;
  donationDate?: string;
  donationTime?: string;
  status: RequestStatus;
}

interface DashboardStats {
  totalDonors: number;
  totalFunding: number;
  totalRequests: number;
  statusCounts: {
    pending: number;
    inprogress: number;
    done: number;
    canceled: number;
  };
}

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

function getStatusClass(status: RequestStatus) {
  switch (status) {
    case "pending":
      return "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50";
    case "inprogress":
      return "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-50";
    case "done":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-100";
  }
}

function statusLabel(status: RequestStatus) {
  return status === "inprogress" ? "In Progress" : status.charAt(0).toUpperCase() + status.slice(1);
}

function formatCurrency(value: number) {
  return `৳${Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })}`;
}

const STATUS_CHART_ROWS: Array<{
  key: keyof DashboardStats["statusCounts"];
  label: string;
  barClass: string;
}> = [
  { key: "pending", label: "Pending", barClass: "bg-rose-500" },
  { key: "inprogress", label: "In Progress", barClass: "bg-amber-500" },
  { key: "done", label: "Done", barClass: "bg-emerald-500" },
  { key: "canceled", label: "Canceled", barClass: "bg-slate-400" },
];

export default function DashboardHomePage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const isLoggedIn = Boolean(session?.user);

  const [role, setRole] = useState<DashboardRole | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [requests, setRequests] = useState<DonationRequestItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }

    let active = true;

    async function loadRole() {
      setRoleLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/api/users/me`, {
          credentials: "include",
          cache: "no-store",
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            json?.message || `Failed to load your profile (${res.status})`,
          );
        }

        const nextRole = json?.data?.role ?? json?.role;
        if (active) {
          setRole(
            nextRole === "volunteer" || nextRole === "admin"
              ? nextRole
              : "donor",
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load your dashboard.",
          );
        }
      } finally {
        if (active) setRoleLoading(false);
      }
    }

    loadRole();
    return () => {
      active = false;
    };
  }, [isLoggedIn, router, sessionLoading]);

  useEffect(() => {
    if (!role) return;

    let active = true;

    async function loadRecentRequests() {
      setRequestsLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `${API_URL}/api/requests?page=1&limit=3&mine=true`,
          {
            credentials: "include",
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

        const rawList = Array.isArray(json)
          ? json
          : (json?.requests ?? json?.data ?? []);
        const list: DonationRequestItem[] = rawList.map(
          (item: Omit<DonationRequestItem, "status"> & { status?: string }) => ({
            ...item,
            status: normalizeStatus(item.status),
          }),
        );

        if (active) setRequests(list.slice(0, 3));
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load requests.",
          );
        }
      } finally {
        if (active) setRequestsLoading(false);
      }
    }

    async function loadStats() {
      setStatsLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/api/dashboard/stats`, {
          credentials: "include",
          cache: "no-store",
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            json?.message || `Failed to load dashboard stats (${res.status})`,
          );
        }

        const data = json?.data ?? json;
        if (active) {
          setStats({
            totalDonors: Number(data?.totalDonors ?? 0),
            totalFunding: Number(data?.totalFunding ?? 0),
            totalRequests: Number(data?.totalRequests ?? 0),
            statusCounts: {
              pending: Number(data?.statusCounts?.pending ?? 0),
              inprogress: Number(data?.statusCounts?.inprogress ?? 0),
              done: Number(data?.statusCounts?.done ?? 0),
              canceled: Number(data?.statusCounts?.canceled ?? 0),
            },
          });
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load dashboard stats.",
          );
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    }

    if (role === "volunteer" || role === "admin") {
      loadStats();
    } else {
      loadRecentRequests();
    }

    return () => {
      active = false;
    };
  }, [role, router]);

  const isPrivileged = role === "volunteer" || role === "admin";
  const userName = session?.user?.name || "User";
  const welcomeDescription = isPrivileged
    ? "Monitor the blood donation network and keep every request moving."
    : "Manage your recent blood donation requests from here.";

  const statCards = stats
    ? [
        {
          title: "Total Donors",
          value: stats.totalDonors.toLocaleString("en-US"),
          helper: "Registered donor accounts",
          icon: Users,
          iconClass: "bg-rose-50 text-rose-600",
        },
        {
          title: "Total Funding",
          value: formatCurrency(stats.totalFunding),
          helper: "Total funds raised",
          icon: Wallet,
          iconClass: "bg-emerald-50 text-emerald-600",
        },
        {
          title: "Total Blood Donation Requests",
          value: stats.totalRequests.toLocaleString("en-US"),
          helper: "All requests across the platform",
          icon: Droplet,
          iconClass: "bg-amber-50 text-amber-600",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <Card className="border-slate-200 shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
              Welcome Back
            </p>
            <CardTitle className="mt-1 text-2xl font-bold text-slate-950">
              {userName}
            </CardTitle>
            <p className="mt-1 text-sm text-slate-600">
              {roleLoading ? "Loading your dashboard..." : welcomeDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isPrivileged && (
              <Link
                href="/dashboard/all-blood-donation-request"
                className={buttonVariants({ variant: "outline" })}
              >
                View All Requests
              </Link>
            )}
            <Link
              href="/dashboard/create-donation-request"
              className={buttonVariants({
                variant: "default",
                className: "bg-rose-600 hover:bg-rose-700",
              })}
            >
              + Create Request
            </Link>
          </div>
        </CardHeader>
      </Card>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {roleLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {!roleLoading && isPrivileged && (
        <>
          {statsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : (
            stats && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {statCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <Card
                        key={card.title}
                        className="border-slate-200 shadow-xs"
                      >
                        <CardContent className="flex items-center justify-between gap-4 p-5">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-600">
                              {card.title}
                            </p>
                            <p className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-950">
                              {card.value}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {card.helper}
                            </p>
                          </div>
                          <span
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${card.iconClass}`}
                          >
                            <Icon className="h-6 w-6" />
                          </span>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>

                <Card className="border-slate-200 shadow-xs">
                  <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-lg font-semibold text-slate-950">
                        Request Status Overview
                      </CardTitle>
                      <p className="mt-1 text-sm text-slate-600">
                        Live distribution of donation requests by current
                        status.
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      Total: {stats.totalRequests.toLocaleString("en-US")}
                    </span>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {STATUS_CHART_ROWS.map((row) => {
                      const count = stats.statusCounts[row.key] ?? 0;
                      const width =
                        stats.totalRequests > 0
                          ? Math.min(
                              100,
                              Math.round((count / stats.totalRequests) * 100),
                            )
                          : 0;

                      return (
                        <div key={row.key}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-700">
                              {row.label}
                            </span>
                            <span className="text-slate-500">{count}</span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${row.barClass}`}
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </>
            )
          )}
        </>
      )}

      {!roleLoading && role === "donor" && (
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold text-slate-950">
              Recent Donation Requests
            </CardTitle>
            <Link
              href="/dashboard/my-donation-requests"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View All
            </Link>
          </CardHeader>

          <CardContent>
            {requestsLoading && (
              <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
            )}

            {!requestsLoading && !error && requests.length === 0 && (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-600">
                  No donation requests yet.
                </p>
                <Link
                  href="/dashboard/create-donation-request"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "mt-3",
                  })}
                >
                  Create your first request
                </Link>
              </div>
            )}

            {!requestsLoading && !error && requests.length > 0 && (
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
                    {requests.map((req) => (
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
                          {[req.donationDate, req.donationTime]
                            .filter(Boolean)
                            .join(" — ") || "—"}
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
                            {statusLabel(req.status)}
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
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
