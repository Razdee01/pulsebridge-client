
import Link from "next/link";
import { BloodGroup } from "@/types/donation";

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

export function HeroSection() {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            Clinical Blood Dispatch Network
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Connect urgent hospital requests with verified donors fast.
          </h1>
          <p className="text-base text-slate-600 sm:text-lg">
            PulseBridge coordinates pending blood requests by district, upazila,
            and blood group.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/dashboard/create-donation-request"
              className="rounded-lg bg-rose-600 px-5 py-3 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Create Blood Request
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Become a Donor
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:w-80">
          {BLOOD_GROUPS.map((group) => (
            <Link
              key={group}
              href={`/requests?bloodGroup=${encodeURIComponent(group)}`}
              className="flex h-12 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-bold text-rose-700 hover:border-rose-300 hover:bg-rose-50"
            >
              {group}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
