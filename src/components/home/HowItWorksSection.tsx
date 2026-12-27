import Link from "next/link";

interface HowItWorksStep {
  code: string;
  title: string;
  detail: string;
}

const STEPS: HowItWorksStep[] = [
  {
    code: "01",
    title: "Post Request",
    detail: "Submit hospital, blood group, location, and schedule.",
  },
  {
    code: "02",
    title: "Commit to Donate",
    detail: "Active donors move pending requests to in-progress.",
  },
  {
    code: "03",
    title: "Track Completion",
    detail: "Requesters, volunteers, and admins finalize status.",
  },
];

export function HowItWorksSection() {
  return (
    <section className="border-t border-slate-200 bg-slate-50 py-12">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">How It Works</h2>
            <p className="text-sm text-slate-600">
              A straightforward dispatch flow from urgent hospital request to
              confirmed donation.
            </p>
          </div>
          <Link
            href="/dashboard/create-donation-request"
            className="text-sm font-semibold text-rose-600 hover:text-rose-700"
          >
            Post a request →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <article
              key={step.code}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <p className="text-xs font-bold text-rose-600">{step.code}</p>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{step.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
