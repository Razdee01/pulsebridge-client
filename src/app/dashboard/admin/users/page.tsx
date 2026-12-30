"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type UserRole = "donor" | "volunteer" | "admin";
type UserStatus = "active" | "blocked";
type AccessState = "checking" | "allowed" | "denied";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  phone?: string;
  avatar?: string;
  createdAt?: string;
}

type UserField = "role" | "status";

function errorMessageWithStatus(json: unknown, status: number, fallback: string) {
  const message =
    json &&
    typeof json === "object" &&
    "message" in json &&
    typeof (json as { message?: unknown }).message === "string"
      ? (json as { message: string }).message.trim()
      : "";
  return `${message || fallback} (HTTP ${status})`;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const isLoggedIn = Boolean(session?.user);

  const [access, setAccess] = useState<AccessState>("checking");
  const [currentProfileId, setCurrentProfileId] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<Record<string, UserField>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }

    let active = true;

    async function checkAdmin() {
      try {
        const res = await fetchWithJwt(`${API_URL}/api/users/me`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }
        if (!res.ok) {
          if (active) {
            setAccess("denied");
            router.replace("/dashboard");
          }
          return;
        }

        const json = await res.json().catch(() => null);
        const profile = json?.data ?? json;
        if (!active) return;

        if (profile?.role !== "admin") {
          setAccess("denied");
          router.replace("/dashboard");
          return;
        }

        setCurrentProfileId(profile?._id ? String(profile._id) : null);
        setAccess("allowed");
      } catch {
        if (active) {
          setAccess("denied");
          router.replace("/dashboard");
        }
      }
    }

    checkAdmin();
    return () => {
      active = false;
    };
  }, [isLoggedIn, sessionLoading, router]);

  useEffect(() => {
    if (access !== "allowed") return;

    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (roleFilter !== "all") params.set("role", roleFilter);
        if (statusFilter !== "all") params.set("status", statusFilter);

        const query = params.toString();
        const res = await fetchWithJwt(
          `${API_URL}/api/admin/users${query ? `?${query}` : ""}`,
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
            errorMessageWithStatus(json, res.status, "Failed to load users"),
          );
        }

        const list: AdminUser[] = json?.data ?? json?.users ?? [];
        if (active) setUsers(list);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load users. Please try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [access, search, roleFilter, statusFilter, router]);

  async function updateRole(user: AdminUser, nextRole: UserRole) {
    if (nextRole === user.role || busy[user._id]) return;

    setBusy((prev) => ({ ...prev, [user._id]: "role" }));
    setError(null);
    setNotice(null);

    try {
      const res = await fetchWithJwt(
        `${API_URL}/api/admin/users/${user._id}/role`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole }),
        },
      );

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          errorMessageWithStatus(json, res.status, "Failed to update role"),
        );
      }

      const updated: Partial<AdminUser> = json?.data ?? {};
      setUsers((prev) =>
        prev.map((item) =>
          item._id === user._id ? { ...item, ...updated } : item,
        ),
      );
      const message = `${user.name}'s role was updated to ${nextRole}.`;
      setNotice(message);
      toast.success("User role updated", { description: message });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not update user role. Please try again.";
      setError(message);
      toast.error("Could not update role", { description: message });
    } finally {
      setBusy((prev) => {
        const next = { ...prev };
        delete next[user._id];
        return next;
      });
    }
  }

  async function toggleStatus(user: AdminUser) {
    if (busy[user._id]) return;
    const nextStatus: UserStatus =
      user.status === "active" ? "blocked" : "active";

    setBusy((prev) => ({ ...prev, [user._id]: "status" }));
    setError(null);
    setNotice(null);

    try {
      const res = await fetchWithJwt(
        `${API_URL}/api/admin/users/${user._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          errorMessageWithStatus(json, res.status, "Failed to update status"),
        );
      }

      const updated: Partial<AdminUser> = json?.data ?? {};
      setUsers((prev) =>
        prev.map((item) =>
          item._id === user._id ? { ...item, ...updated } : item,
        ),
      );
      const message = `${user.name} was marked ${nextStatus === "active" ? "active" : "blocked"}.`;
      setNotice(message);
      toast.success(
        nextStatus === "active" ? "User activated" : "User blocked",
        { description: message },
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not update user status. Please try again.";
      setError(message);
      toast.error("Could not update status", { description: message });
    } finally {
      setBusy((prev) => {
        const next = { ...prev };
        delete next[user._id];
        return next;
      });
    }
  }

  if (sessionLoading || access === "checking") {
    return (
      <div className="py-10 text-sm text-slate-600">Checking access...</div>
    );
  }

  if (access !== "allowed") {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
          Admin Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
          Manage Users
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Search profiles, assign roles, and activate or block accounts.
        </p>
      </div>

      <Card className="border-slate-200 shadow-xs">
        <CardHeader className="space-y-4">
          <CardTitle className="text-lg font-semibold text-slate-950">
            Users
          </CardTitle>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="user-search">Search</Label>
              <Input
                id="user-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="role-filter">Role</Label>
              <select
                id="role-filter"
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as "all" | UserRole)
                }
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
              >
                <option value="all">All roles</option>
                <option value="donor">Donor</option>
                <option value="volunteer">Volunteer</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status-filter">Status</Label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | UserStatus)
                }
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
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
          {notice && !error && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {notice}
            </div>
          )}

          {loading ? (
            <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
          ) : users.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-600">
              No users match these filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Avatar</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => {
                    const isSelf = currentProfileId === user._id;
                    const rowField = busy[user._id];
                    const rowBusy = Boolean(rowField);
                    return (
                      <TableRow key={user._id}>
                        <TableCell>
                          <UserAvatar
                            name={user.name}
                            email={user.email}
                            image={user.avatar}
                            size="sm"
                          />
                        </TableCell>
                        <TableCell>
                          <span className="block font-medium text-slate-900">
                            {user.name}
                            {isSelf && (
                              <span className="ml-2 text-xs font-normal text-slate-500">
                                (you)
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {user.email}
                          </span>
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {[user.district, user.upazila]
                            .filter(Boolean)
                            .join(", ") || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="border-slate-200 bg-slate-50 capitalize text-slate-700"
                          >
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              user.status === "active"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-rose-200 bg-rose-50 text-rose-700"
                            }
                          >
                            {user.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {rowBusy && (
                              <span className="text-xs text-slate-500">
                                Saving...
                              </span>
                            )}
                            {user.role !== "volunteer" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isSelf || rowBusy}
                                title={
                                  isSelf
                                    ? "You cannot change your own admin role"
                                    : undefined
                                }
                                onClick={() => updateRole(user, "volunteer")}
                              >
                                Make Volunteer
                              </Button>
                            )}
                            {user.role !== "admin" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={rowBusy}
                                onClick={() => updateRole(user, "admin")}
                              >
                                Make Admin
                              </Button>
                            )}
                            {user.role !== "donor" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isSelf || rowBusy}
                                title={
                                  isSelf
                                    ? "You cannot change your own admin role"
                                    : undefined
                                }
                                onClick={() => updateRole(user, "donor")}
                              >
                                Make Donor
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className={
                                user.status === "active"
                                  ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }
                              disabled={isSelf || rowBusy}
                              title={
                                isSelf
                                  ? "You cannot block your own admin account"
                                  : undefined
                              }
                              onClick={() => toggleStatus(user)}
                            >
                              {user.status === "active" ? "Block" : "Unblock"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
