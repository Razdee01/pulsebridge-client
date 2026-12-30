"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";
import { FUNDING_CURRENCY } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface FundingRow {
  name: string;
  amount: number;
  date: string;
  currency: string;
}

interface Notice {
  type: "success" | "info";
  message: string;
}

function formatMoney(amount: number, currency = FUNDING_CURRENCY) {
  const code = (currency || FUNDING_CURRENCY).toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(Number(amount) || 0);
  } catch {
    return `${code} ${(Number(amount) || 0).toFixed(2)}`;
  }
}

function formatDate(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function FundingPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const isLoggedIn = Boolean(session?.user);

  const [donations, setDonations] = useState<FundingRow[]>([]);
  const [totalFunding, setTotalFunding] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [amount, setAmount] = useState("25");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
    }
  }, [isLoggedIn, router, sessionLoading]);

  // Handle Stripe Checkout return query params.
  useEffect(() => {
    if (sessionLoading || !isLoggedIn) return;

    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const canceled = params.get("canceled");
    let active = true;

    async function confirmFunding(id: string) {
      setConfirming(true);
      setError(null);
      setNotice(null);
      try {
        const res = await fetchWithJwt(`${API_URL}/api/funding/confirm`, {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: id }),
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            `${json?.message || "Failed to confirm funding"} (HTTP ${res.status})`,
          );
        }

        if (active) {
          const message =
            "Payment confirmed. Thank you for supporting PulseBridge!";
          setNotice({
            type: "success",
            message,
          });
          toast.success("Payment confirmed", {
            description: "Thank you for supporting PulseBridge!",
          });
          setPage(1);
          setReloadKey((key) => key + 1);
          window.history.replaceState({}, "", window.location.pathname);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof Error
              ? err.message
              : "Could not confirm your funding payment.";
          setError(message);
          toast.error("Funding confirmation failed", {
            description: message,
          });
        }
      } finally {
        if (active) setConfirming(false);
      }
    }

    async function handleReturnParams() {
      if (canceled === "1" && !sessionId) {
        if (!active) return;
        setNotice({
          type: "info",
          message: "Funding checkout was canceled. No charge was made.",
        });
        toast.info("Funding checkout canceled", {
          description: "No charge was made.",
        });
        window.history.replaceState({}, "", window.location.pathname);
        return;
      }

      if (!sessionId) return;
      await confirmFunding(sessionId);
    }

    handleReturnParams();

    return () => {
      active = false;
    };
  }, [isLoggedIn, router, sessionLoading]);

  // Load paginated donations + total paid funding.
  useEffect(() => {
    if (sessionLoading || !isLoggedIn) return;

    let active = true;

    async function loadFunding() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        const res = await fetchWithJwt(
          `${API_URL}/api/funding?${params.toString()}`,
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
            `${json?.message || "Failed to load funding"} (HTTP ${res.status})`,
          );
        }

        const rawRows = Array.isArray(json)
          ? json
          : (json?.data ?? json?.fundings ?? []);
        const rows: FundingRow[] = rawRows.map(
          (item: {
            name?: string;
            amount?: number;
            date?: string;
            currency?: string;
          }) => ({
            name: item.name || "Anonymous",
            amount: Number(item.amount ?? 0),
            date: item.date || "",
            currency: item.currency || FUNDING_CURRENCY,
          }),
        );
        const pages = Number(json?.pagination?.totalPages ?? 1);

        if (active) {
          setDonations(rows);
          setTotalFunding(Number(json?.totalFunding ?? 0));
          setTotalPages(
            Number.isFinite(pages) && pages > 0 ? Math.ceil(pages) : 1,
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load funding.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFunding();

    return () => {
      active = false;
    };
  }, [isLoggedIn, page, reloadKey, router, sessionLoading]);

  function openModal() {
    setCheckoutError(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    if (checkingOut) return;
    setCheckoutError(null);
    setIsModalOpen(false);
  }

  async function handleCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError(null);

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      const message = "Enter a valid amount greater than 0.";
      setCheckoutError(message);
      toast.error("Invalid funding amount", { description: message });
      return;
    }

    setCheckingOut(true);
    try {
      const res = await fetchWithJwt(`${API_URL}/api/funding/checkout`, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numericAmount }),
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          `${json?.message || "Failed to start checkout"} (HTTP ${res.status})`,
        );
      }

      const checkoutUrl =
        typeof json?.url === "string"
          ? json.url
          : typeof json?.data?.url === "string"
            ? json.data.url
            : "";
      if (!checkoutUrl) {
        throw new Error("Checkout URL is missing from the server response.");
      }

      window.location.assign(checkoutUrl);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not start Stripe checkout.";
      setCheckoutError(message);
      toast.error("Could not start checkout", { description: message });
    } finally {
      setCheckingOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Funding
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Support PulseBridge with a demo Stripe test-mode donation.
          </p>
        </div>
        <Button
          type="button"
          onClick={openModal}
          className="bg-rose-600 text-white hover:bg-rose-700"
        >
          Give Fund
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {confirming && (
        <div
          role="status"
          className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800"
        >
          Confirming your payment with Stripe...
        </div>
      )}

      {notice && !confirming && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {notice.message}
        </div>
      )}

      <Card className="border-slate-200 shadow-xs">
        <CardContent className="flex items-center justify-between gap-4 p-5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-600">Total Funding</p>
            <p className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-950">
              {formatMoney(totalFunding)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Sum of confirmed paid donations only.
            </p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wallet className="h-6 w-6" />
          </span>
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-950">
            Donations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
          ) : donations.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">
                No funding donations yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Donor Name</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {donations.map((donation, index) => (
                    <TableRow key={`${donation.date}-${donation.name}-${index}`}>
                      <TableCell className="font-medium text-slate-900">
                        {donation.name}
                      </TableCell>
                      <TableCell className="font-semibold text-emerald-700">
                        {formatMoney(donation.amount, donation.currency)}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {formatDate(donation.date)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="funding-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="funding-modal-title"
              className="text-lg font-semibold text-slate-950"
            >
              Give Fund
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Demo/test mode only. Enter a USD amount and continue to Stripe
              Checkout.
            </p>

            <form
              onSubmit={handleCheckout}
              noValidate
              className="mt-4 space-y-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="funding-amount"
                  className="text-sm font-medium text-slate-700"
                >
                  Amount (USD)
                </label>
                <Input
                  id="funding-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                  autoFocus
                />
              </div>

              {checkoutError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
                >
                  {checkoutError}
                </div>
              )}

              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Use Stripe test card{" "}
                <span className="font-semibold text-slate-800">
                  4242 4242 4242 4242
                </span>
                , any future expiry date, any CVC, and any postal code.
              </p>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeModal}
                  disabled={checkingOut}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={checkingOut}
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  {checkingOut ? "Redirecting..." : "Continue to Stripe"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
