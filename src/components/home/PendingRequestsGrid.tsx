import { DonationRequest } from "@/types/donation";
import Link from "next/link";


interface PendingRequestsGridProps {
  requests: DonationRequest[];
}

export function PendingRequestsGrid({ requests }: PendingRequestsGridProps) {
  const pending = Array.isArray(requests)
    ? requests.filter((item) => item.status === "pending").slice(0, 6)
    : [];

  return (
    <section className="border-t border-slate-200 bg-white py-12">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">
              Urgent Pending Requests
            </h2>
            <p className="text-sm text-slate-600">
              Live dispatches waiting for donor commitment.
            </p>
          </div>
          <Link
            href="/requests"
            className="text-sm font-semibold text-rose-600 hover:text-rose-700"
          >
            View all →
          </Link>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            No pending requests right now.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pending.map((req) => (
              <article
                key={req.id ?? req._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                      {req.bloodGroup}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {req.unitsNeeded} unit{req.unitsNeeded === 1 ? "" : "s"}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {req.hospitalName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {req.upazila}, {req.district}
                  </p>
                </div>

                <Link
                  href={`/requests/${req.id ?? req._id}`}
                  className="mt-4 inline-block text-xs font-semibold text-rose-600 hover:underline"
                >
                  View request →
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
