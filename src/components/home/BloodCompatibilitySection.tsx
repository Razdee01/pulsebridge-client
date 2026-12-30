import Link from "next/link";
import type { BloodGroup } from "@/types/donation";

interface CompatibilityRow {
  group: BloodGroup;
  canDonateTo: BloodGroup[];
  canReceiveFrom: BloodGroup[];
  note: string;
}

const COMPATIBILITY_ROWS: CompatibilityRow[] = [
  {
    group: "O-",
    canDonateTo: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    canReceiveFrom: ["O-"],
    note: "Universal red-cell donor for emergencies.",
  },
  {
    group: "O+",
    canDonateTo: ["O+", "A+", "B+", "AB+"],
    canReceiveFrom: ["O-", "O+"],
    note: "Most common group; high daily demand.",
  },
  {
    group: "A-",
    canDonateTo: ["A-", "A+", "AB-", "AB+"],
    canReceiveFrom: ["O-", "A-"],
    note: "Helps A and AB patients across Rh types.",
  },
  {
    group: "A+",
    canDonateTo: ["A+", "AB+"],
    canReceiveFrom: ["O-", "O+", "A-", "A+"],
    note: "Frequently requested for scheduled surgeries.",
  },
  {
    group: "B-",
    canDonateTo: ["B-", "B+", "AB-", "AB+"],
    canReceiveFrom: ["O-", "B-"],
    note: "Crucial match for B- and AB- recipients.",
  },
  {
    group: "B+",
    canDonateTo: ["B+", "AB+"],
    canReceiveFrom: ["O-", "O+", "B-", "B+"],
    note: "High-volume match in regional hospitals.",
  },
  {
    group: "AB-",
    canDonateTo: ["AB-", "AB+"],
    canReceiveFrom: ["O-", "A-", "B-", "AB-"],
    note: "Rare donor type; targeted dispatch helps most.",
  },
  {
    group: "AB+",
    canDonateTo: ["AB+"],
    canReceiveFrom: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    note: "Universal red-cell recipient.",
  },
];

export function BloodCompatibilitySection() {
  return (
    <section id="blood-compatibility" className="border-t border-slate-200 bg-slate-50 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">
              Blood Group Compatibility
            </h2>
            <p className="text-sm text-slate-600">
              Quick red-cell reference before you commit to a request. Final
              cross-matching always happens at the hospital lab.
            </p>
          </div>
          <Link
            href="/requests"
            className="text-sm font-semibold text-rose-600 hover:text-rose-700"
          >
            Browse requests →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COMPATIBILITY_ROWS.map((row) => (
            <div
              key={row.group}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-rose-100 px-2.5 py-1 text-sm font-bold text-rose-800">
                    {row.group}
                  </span>
                  <Link
                    href={`/requests?bloodGroup=${encodeURIComponent(row.group)}`}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Filter
                  </Link>
                </div>

                <p className="text-xs text-slate-500">{row.note}</p>

                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">
                      Can donate to:{" "}
                    </span>
                    <span className="text-slate-600">
                      {row.canDonateTo.join(", ")}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">
                      Can receive from:{" "}
                    </span>
                    <span className="text-slate-600">
                      {row.canReceiveFrom.join(", ")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
