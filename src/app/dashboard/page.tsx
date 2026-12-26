"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client"; // adjust path if needed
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

interface DonationRequestItem {
  _id: string;
  recipientName: string;
  hospitalName: string;
  district: string;
  upazila?: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  status: "pending" | "inprogress" | "done" | "canceled";
}

function getStatusClass(status: DonationRequestItem["status"]) {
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

export default function DashboardHomePage() {
  const { data: session } = useSession();
  const [requests, setRequests] = useState<DonationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRecent() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/api/requests?page=1&limit=3`, {
          credentials: "include",
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error(`Failed to load requests (${res.status})`);
        }

        const json = await res.json();
        const list = Array.isArray(json)
          ? json
          : (json.requests ?? json.data ?? []);

        if (active) setRequests(list.slice(0, 3));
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

    loadRecent();
    return () => {
      active = false;
    };
  }, []);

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
              {session?.user?.name || "Donor"}
            </CardTitle>
            <p className="mt-1 text-sm text-slate-600">
              Manage your recent blood donation requests from here.
            </p>
          </div>
          <Link
            href="/dashboard/requests/new"
            className={buttonVariants({
              variant: "default",
              className: "bg-rose-600 hover:bg-rose-700",
            })}
          >
            + Create Request
          </Link>
        </CardHeader>
      </Card>

      {/* Recent Requests Table */}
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
          {loading && (
            <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
          )}

          {!loading && error && (
            <p className="text-sm text-rose-600">{error}</p>
          )}

          {!loading && !error && requests.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">
                No donation requests yet.
              </p>
              <Link
                href="/dashboard/requests/new"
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

          {!loading && !error && requests.length > 0 && (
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
                        {req.recipientName}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {req.district}
                        {req.upazila ? `, ${req.upazila}` : ""}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {req.donationDate} · {req.donationTime}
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
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
