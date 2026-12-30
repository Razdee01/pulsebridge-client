"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
type DashboardRole = "donor" | "volunteer" | "admin";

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
  requesterName?: string | null;
  requesterEmail?: string | null;
  requesterAuthUserId?: string;
  donorName?: string | null;
  donorEmail?: string | null;
}

type RawDonationRequestItem = Omit<DonationRequestItem, "status"> & {
  status?: string;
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

const STATUS_FILTERS: Array<{ label: string; value: "all" | RequestStatus }> = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "inprogress" },
  { label: "Done", value: "done" },
  { label: "Canceled", value: "canceled" },
];

function getStatusActions(
  status: RequestStatus,
): Array<{ label: string; value: RequestStatus; primary?: boolean }> {
  switch (status) {
    case "pending":
      return [
        { label: "Mark In Progress", value: "inprogress", primary: true },
        { label: "Cancel", value: "canceled" },
      ];
    case "inprogress":
      return [
        { label: "Mark Done", value: "done", primary: true },
        { label: "Cancel", value: "canceled" },
      ];
    default:
      return [];
  }
}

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

function requestDisplayName(req: DonationRequestItem) {
  return req.recipientName || req.patientName || "this request";
}

interface RequestsQueueProps {
  /** Only admins can access this queue when true; staff (volunteer/admin) otherwise. */
  requireAdmin?: boolean;
  showDelete?: boolean;
  title?: string;
  description?: string;
}

export default function RequestsQueue({
  requireAdmin = false,
  title = "All Blood Donation Requests",
  description,
}: RequestsQueueProps) {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const isLoggedIn = Boolean(session?.user);

  const [roleChecked, setRoleChecked] = useState(false);
  const [role, setRole] = useState<DashboardRole | null>(null);

  const [requests, setRequests] = useState<DonationRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | RequestStatus>(
    "all",
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingRows, setUpdatingRows] = useState<
    Record<string, RequestStatus>
  >({});
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }

    let active = true;

    async function checkRole() {
      try {
        const res = await fetchWithJwt(`${API_URL}/api/users/me`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }
        if (!res.ok) {
          if (active) router.replace("/dashboard");
          return;
        }
        const json = await res.json().catch(() => null);
        const currentRole = json?.data?.role ?? json?.role ?? null;
        if (!active) return;

        const allowed =
          currentRole === "admin" ||
          (!requireAdmin && currentRole === "volunteer");

        if (!allowed) {
          if (currentRole === "volunteer" || currentRole === "admin") {
            setRole(currentRole);
            setRoleChecked(true);
          }
          router.replace("/dashboard");
          return;
        }

        setRole(currentRole);
        setRoleChecked(true);
      } catch {
        if (active) router.replace("/dashboard");
      }
    }

    checkRole();
    return () => {
      active = false;
    };
  }, [isLoggedIn, requireAdmin, sessionLoading, router]);

  useEffect(() => {
    if (!roleChecked || !role) return;
    if (requireAdmin ? role !== "admin" : role === "donor") return;

    let active = true;

    async function loadRequests() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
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
            json?.message || `Failed to load requests (HTTP ${res.status})`,
          );
        }

        const rawList: RawDonationRequestItem[] = Array.isArray(json)
          ? json
          : (json?.requests ?? json?.data ?? []);
        const list: DonationRequestItem[] = rawList.map((item) => ({
          ...item,
          status: normalizeStatus(item.status),
        }));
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
            err instanceof Error ? err.message : "Could not load requests.",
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
  }, [roleChecked, role, page, statusFilter, reloadKey, requireAdmin, router]);

  async function handleStatusChange(id: string, nextStatus: RequestStatus) {
    const normalizedNextStatus = normalizeStatus(nextStatus);
    const currentRequest = requests.find((item) => item._id === id);
    if (
      !currentRequest ||
      currentRequest.status === normalizedNextStatus ||
      updatingRows[id] ||
      deletingId === id
    ) {
      return;
    }

    setUpdatingRows((prev) => ({ ...prev, [id]: normalizedNextStatus }));
    setError(null);

    try {
      const res = await fetchWithJwt(`${API_URL}/api/requests/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: normalizedNextStatus }),
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const backendMessage =
          typeof json?.message === "string" && json.message.trim()
            ? json.message.trim()
            : `Failed to update request status`;
        throw new Error(`${backendMessage} (HTTP ${res.status})`);
      }

      const savedStatus = normalizeStatus(
        json?.data?.status,
        normalizedNextStatus,
      );
      setRequests((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, status: savedStatus } : item,
        ),
      );
      toast.success("Request status updated", {
        description: `Marked ${requestDisplayName(currentRequest)} as ${
          savedStatus === "inprogress" ? "in progress" : savedStatus
        }.`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Status update failed. Please try again.";
      setRequests((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, status: currentRequest.status }
            : item,
        ),
      );
      setError(message);
      toast.error("Could not update request status", {
        description: message,
      });
    } finally {
      setUpdatingRows((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  async function handleDelete(req: DonationRequestItem) {
    const confirmed = window.confirm(
      `Delete the blood donation request for ${requestDisplayName(
        req,
      )}? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingId(req._id);
    setError(null);

    try {
      const res = await fetchWithJwt(`${API_URL}/api/requests/${req._id}`, {
        method: "DELETE",
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const backendMessage =
          typeof json?.message === "string" && json.message.trim()
            ? json.message.trim()
            : "Failed to delete request";
        throw new Error(`${backendMessage} (HTTP ${res.status})`);
      }

      if (requests.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        setReloadKey((prev) => prev + 1);
      }
      toast.success("Request deleted", {
        description: `Removed the request for ${requestDisplayName(req)}.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Delete failed. Please try again.";
      setError(message);
      toast.error("Could not delete request", { description: message });
    } finally {
      setDeletingId(null);
    }
  }

  if (sessionLoading || !roleChecked) {
    return (
      <div className="py-10 text-sm text-slate-600">Checking access...</div>
    );
  }

  if (!role || (requireAdmin ? role !== "admin" : role === "donor")) {
    return null;
  }

  const eyebrow =
    role === "admin" ? "Admin Dashboard" : "Volunteer Dashboard";
  const canManageRequests = role === "admin";
  const resolvedDescription =
    description ??
    (role === "volunteer"
      ? "Review every request in the queue and update donation statuses. Editing and deleting requests is restricted for volunteers."
      : "Review every request in the queue, update donation statuses, and edit or delete requests.");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{resolvedDescription}</p>
      </div>

      <Card className="border-slate-200 shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg font-semibold text-slate-950">
            Requests Queue
          </CardTitle>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className={active ? "bg-rose-600 hover:bg-rose-700" : ""}
                  onClick={() => {
                    setStatusFilter(opt.value);
                    setPage(1);
                  }}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
          ) : requests.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-600">
              No blood donation requests found for this filter.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Recipient / Requester</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Donation Date</TableHead>
                      <TableHead>Donation Time</TableHead>
                      <TableHead>Blood Group</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Donor Info</TableHead>
                      <TableHead>Update Status</TableHead>
                      <TableHead className="text-right">
                        {canManageRequests ? "Details / Edit / Delete" : "Details"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((req) => {
                      const actions = getStatusActions(req.status);
                      const rowBusy =
                        Boolean(updatingRows[req._id]) ||
                        deletingId === req._id;

                      return (
                        <TableRow key={req._id}>
                          <TableCell className="font-medium text-slate-900">
                            <span className="block">
                              {req.recipientName ||
                                req.patientName ||
                                "Unnamed recipient"}
                            </span>
                            <span className="mt-0.5 block text-xs font-normal text-slate-500">
                              Requested by{" "}
                              {req.requesterName || "Unknown requester"}
                            </span>
                            {req.requesterEmail && (
                              <span className="block text-[11px] font-normal text-slate-400">
                                {req.requesterEmail}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-slate-600">
                            {req.district}
                            {req.upazila ? `, ${req.upazila}` : ""}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-slate-600">
                            {req.donationDate || "Not specified"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-slate-600">
                            {req.donationTime || "Not specified"}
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
                              {req.status === "inprogress"
                                ? "in progress"
                                : req.status}
                            </Badge>
                          </TableCell>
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
                          <TableCell>
                            {actions.length === 0 ? (
                              <span className="text-xs text-slate-400">
                                No actions
                              </span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                {actions.map((action) => {
                                  const isThisActionSaving =
                                    updatingRows[req._id] === action.value;
                                  return (
                                    <Button
                                      key={action.value}
                                      type="button"
                                      size="sm"
                                      variant={
                                        action.primary ? "default" : "outline"
                                      }
                                      className={
                                        action.primary
                                          ? "bg-rose-600 hover:bg-rose-700"
                                          : ""
                                      }
                                      disabled={rowBusy}
                                      onClick={() =>
                                        handleStatusChange(
                                          req._id,
                                          action.value,
                                        )
                                      }
                                    >
                                      {isThisActionSaving
                                        ? "Saving..."
                                        : action.label}
                                    </Button>
                                  );
                                })}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/requests/${req._id}`}
                                className={buttonVariants({
                                  variant: "ghost",
                                  size: "sm",
                                })}
                              >
                                View
                              </Link>
                              {canManageRequests && (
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
                                    disabled={rowBusy}
                                    onClick={() => handleDelete(req)}
                                  >
                                    {deletingId === req._id
                                      ? "Deleting..."
                                      : "Delete"}
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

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
