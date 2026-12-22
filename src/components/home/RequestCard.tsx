import Link from "next/link";
import { PublicDonationRequest } from "@/types/donation";

export function RequestCard({ item }: { item: PublicDonationRequest }) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="rounded-md bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
            {item.bloodGroup}
          </span>
          <span className="text-xs font-medium uppercase text-amber-700">
            {item.status}
          </span>
        </div>
        <h3 className="text-lg font-semibold text-slate-900">
          {item.hospitalName}
        </h3>
        <p className="text-sm text-slate-600">
          {item.district}, {item.upazila}
        </p>
        <p className="line-clamp-2 text-sm text-slate-500">{item.message}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          {item.donationDate} · {item.donationTime}
        </span>
        <Link
          href={`/requests/${item._id}`}
          className="font-semibold text-rose-600 hover:underline"
        >
          Details
        </Link>
      </div>
    </article>
  );
}
