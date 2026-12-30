"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Droplet, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FUNDING_CURRENCY } from "@/lib/routes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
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
  requesterName?: string | null;
  requesterEmail?: string | null;
  hospitalName: string;
  district: string;
  upazila?: string;
  bloodGroup: string;
  donationDate?: string;
  donationTime?: string;
  status: RequestStatus;
  donorName?: string | null;
  donorEmail?: string | null;
}

interface StatusCounts {
  pending: number;
  inprogress: number;
  done: number;
  canceled: number;
}

interface DashboardStats {
  totalDonors: number;
  totalFunding: number;
  totalRequests: number;
  statusCounts: StatusCounts;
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
  return status === "inprogress"
    ? "In Progress"
    : status.charAt(0).toUpperCase() + status.slice(1);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: FUNDING_CURRENCY.toUpperCase(),
  }).format(Number(value || 0));
}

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
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DonationRequestItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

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
        const res = await fetchWithJwt(`${API_URL}/api/users/me`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            `${json?.message || "Failed to load your profile"} (HTTP ${res.status})`,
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
        const params = new URLSearchParams({
          page: "1",
          limit: "3",
        });
        if (role === "donor") {
          params.set("mine", "true");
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
            `${json?.message || "Failed to load requests"} (HTTP ${res.status})`,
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
        const res = await fetchWithJwt(`${API_URL}/api/dashboard/stats`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            `${json?.message || "Failed to load dashboard stats"} (HTTP ${res.status})`,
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
    }
    loadRecentRequests();

    return () => {
      active = false;
    };
  }, [role, router]);

  async function handleStatusUpdate(id: string, nextStatus: RequestStatus) {
    setUpdatingId(id);
    setError(null);
    try {
      const res = await fetchWithJwt(`${API_URL}/api/requests/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.message || `Failed to update request (${res.status})`);
      }
      setRequests((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, status: nextStatus } : item,
        ),
      );
      toast.success("Request status updated", {
        description: `Marked ${nextStatus === "inprogress" ? "in progress" : nextStatus}.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not update request status.";
      setError(message);
      toast.error("Could not update request", { description: message });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDeleteRequest() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetchWithJwt(
        `${API_URL}/api/requests/${deleteTarget._id}`,
        { method: "DELETE" },
      );
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.message || `Failed to delete request (${res.status})`);
      }
      setRequests((prev) =>
        prev.filter((item) => item._id !== deleteTarget._id),
      );
      toast.success("Request deleted", {
        description: "The blood donation request was removed.",
      });
      setDeleteTarget(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not delete request.";
      setError(message);
      toast.error("Could not delete request", { description: message });
    } finally {
      setDeleting(false);
    }
  }

  const isPrivileged = role === "volunteer" || role === "admin";
  const chartRows = stats
    ? [
        { label: "Pending", value: stats.statusCounts.pending, color: "bg-rose-500" },
        {
          label: "In Progress",
          value: stats.statusCounts.inprogress,
          color: "bg-amber-500",
        },
        { label: "Done", value: stats.statusCounts.done, color: "bg-emerald-500" },
        {
          label: "Canceled",
          value: stats.statusCounts.canceled,
          color: "bg-slate-400",
        },
      ]
    : [];
  const chartMax = Math.max(1, ...chartRows.map((row) => row.value));
  const userName = session?.user?.name || "User";
  const welcomeDescription = isPrivileged
    ? "Monitor the blood donation network and keep every request moving."
    : "Manage your recent blood donation requests from here.";
  const queueHref =
    role === "admin"
      ? "/dashboard/all-blood-donation-request"
      : role === "volunteer"
        ? "/dashboard/all-blood-donation-request"
        : "/dashboard/my-donation-requests";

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
                href={queueHref}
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
            )
          )}
          {!statsLoading && stats && (
            <Card className="border-slate-200 shadow-xs">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-slate-950">
                  Request Status Overview
                </CardTitle>
                <p className="text-sm text-slate-600">
                  Live distribution of all blood donation requests by status.
                </p>
              </CardHeader>
              <CardContent>
                <div
                  className="space-y-3"
                  role="img"
                  aria-label="Bar chart of blood donation requests by status"
                >
                  {chartRows.map((row) => (
                    <div key={row.label} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 text-xs font-medium text-slate-600">
                        {row.label}
                      </span>
                      <div className="h-6 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${row.color}`}
                          style={{
                            width: `${Math.max(
                              row.value > 0 ? 6 : 0,
                              Math.round((row.value / chartMax) * 100),
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-xs font-semibold text-slate-800">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!roleLoading && role && (isPrivileged || requestsLoading || requests.length > 0) && (
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-semibold text-slate-950">
                Recent Donation Requests
              </CardTitle>
              <p className="mt-1 text-sm text-slate-600">
                {isPrivileged
                  ? "The 3 most recently created requests."
                  : "Your 3 most recent blood donation requests."}
              </p>
            </div>
            <Link
              href={queueHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View All
            </Link>
          </CardHeader>

          <CardContent>
            {requestsLoading && (
              <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
            )}

            {!requestsLoading && requests.length > 0 && (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Blood Group</TableHead>
                      <TableHead>Status</TableHead>
                      {!isPrivileged && <TableHead>Donor Info</TableHead>}
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((req) => (
                      <TableRow key={req._id}>
                        <TableCell className="font-medium text-slate-900">
                          <span className="block">
                            {req.recipientName ||
                              req.patientName ||
                              "Unnamed recipient"}
                          </span>
                          {isPrivileged && req.requesterName && (
                            <span className="mt-0.5 block text-xs font-normal text-slate-500">
                              Requested by {req.requesterName}
                            </span>
                          )}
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
                        {!isPrivileged && (
                          <TableCell className="text-slate-600">
                            {req.status === "inprogress" ? (
                              req.donorName || req.donorEmail ? (
                                <>
                                  <span className="block text-slate-900">
                                    {req.donorName || "Assigned donor"}
                                  </span>
                                  {req.donorEmail && (
                                    <span className="block text-xs text-slate-500">
                                      {req.donorEmail}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Not assigned
                                </span>
                              )
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </TableCell>
                        )}
                        <TableCell className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            {!isPrivileged && req.status === "inprogress" && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-7 bg-emerald-600 px-2 text-xs hover:bg-emerald-700"
                                  disabled={updatingId === req._id}
                                  onClick={() =>
                                    handleStatusUpdate(req._id, "done")
                                  }
                                >
                                  Done
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs"
                                  disabled={updatingId === req._id}
                                  onClick={() =>
                                    handleStatusUpdate(req._id, "canceled")
                                  }
                                >
                                  Cancel
                                </Button>
                              </>
                            )}
                            <Link
                              href={`/requests/${req._id}`}
                              className={buttonVariants({
                                variant: "ghost",
                                size: "sm",
                              })}
                            >
                              View
                            </Link>
                            {!isPrivileged && (
                              <>
                                <Link
                                  href={`/dashboard/edit-request/${req._id}`}
                                  className={buttonVariants({
                                    variant: "outline",
                                    size: "sm",
                                  })}
                                >
                                  Edit
                                </Link>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="border-rose-200 text-rose-700 hover:bg-rose-50"
                                  onClick={() => setDeleteTarget(req)}
                                >
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete donation request?"
        description={`This will permanently remove the request for ${
          deleteTarget?.recipientName ||
          deleteTarget?.patientName ||
          "this recipient"
        }. This action cannot be undone.`}
        confirmLabel="Delete request"
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDeleteRequest}
      />
    </div>
  );
}
