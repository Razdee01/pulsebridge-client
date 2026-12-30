import Link from "next/link";

interface EligibilityCard {
  code: string;
  title: string;
  requirement: string;
  detail: string;
}

const ELIGIBILITY_CARDS: EligibilityCard[] = [
  {
    code: "01",
    title: "Age & Weight",
    requirement: "18–65 yrs · 50+ kg",
    detail:
      "Most blood banks require donors to meet basic age and minimum weight thresholds before screening.",
  },
  {
    code: "02",
    title: "Donation Gap",
    requirement: "Wait between donations",
    detail:
      "Give your body time to recover between whole-blood donations and follow your hospital's guidance.",
  },
  {
    code: "03",
    title: "Health & Vitals",
    requirement: "Feeling well today",
    detail:
      "No active fever, infection, or recent antibiotics; final hemoglobin and BP checks happen on site.",
  },
  {
    code: "04",
    title: "Prep & ID",
    requirement: "Hydrated + photo ID",
    detail:
      "Eat a normal meal, drink water beforehand, and bring valid ID plus the patient's hospital slip.",
  },
];

export function EligibilitySection() {
  return (
    <section id="eligibility" className="border-t border-slate-200 bg-white py-12">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">
              Before You Commit to Donate
            </h2>
            <p className="text-sm text-slate-600">
              General readiness checks for donors. Final medical clearance
              always belongs to the hospital screening team.
            </p>
          </div>
          <Link
            href="/register"
            className="text-sm font-semibold text-rose-600 hover:text-rose-700"
          >
            Register as donor →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ELIGIBILITY_CARDS.map((card) => (
            <article
              key={card.code}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5"
            >
              <div className="space-y-2">
                <p className="text-xs font-bold text-rose-600">{card.code}</p>
                <h3 className="text-lg font-semibold text-slate-900">
                  {card.title}
                </h3>
                <p className="text-xs font-semibold text-slate-700">
                  {card.requirement}
                </p>
                <p className="text-sm text-slate-600">{card.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
