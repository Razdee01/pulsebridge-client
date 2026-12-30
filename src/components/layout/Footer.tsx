import Link from "next/link";

const PLATFORM_LINKS = [
  { href: "/requests", label: "Browse Requests" },
  { href: "/dashboard/create-donation-request", label: "Post Request" },
  { href: "/dashboard", label: "Dashboard" },
];

const ACCOUNT_LINKS = [
  { href: "/login", label: "Login" },
  { href: "/register", label: "Become a Donor" },
  { href: "/find-donor", label: "Find a Donor" },
  { href: "/#contact", label: "Contact Us" },
];

const USEFUL_LINKS = [
  { href: "/requests", label: "Pending Requests" },
  { href: "/find-donor", label: "Donor Directory" },
  { href: "/#blood-compatibility", label: "Blood Compatibility" },
  { href: "/#eligibility", label: "Donor Eligibility" },
  { href: "/#contact", label: "Contact Us" },
];

const BLOOD_GROUPS = [
  "O-",
  "O+",
  "A-",
  "A+",
  "B-",
  "B+",
  "AB-",
  "AB+",
] as const;

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-xl font-bold text-white"
            >
              <span className="inline-block h-3 w-3 rounded-full bg-rose-500" />
              PulseBridge
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Clinical blood dispatch coordination linking urgent hospital
              requests with verified donors. Built for fast district and upazila
              matching—never a substitute for emergency medical care or hospital
              lab cross-matching.
            </p>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs leading-relaxed text-slate-300">
              <span className="font-semibold text-rose-400">
                Emergency note:{" "}
              </span>
              For life-threatening bleeding or trauma, go straight to the
              nearest hospital emergency unit and coordinate blood bank
              cross-match on site.
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>Contact: +880 1712-345678</span>
              <a
                href="https://x.com/pulsebridge"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PulseBridge on X"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-3.5 w-3.5 fill-current"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Useful Links
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              {USEFUL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Quick Groups
            </h3>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {BLOOD_GROUPS.map((group) => (
                <Link
                  key={group}
                  href={`/requests?bloodGroup=${encodeURIComponent(group)}`}
                  className="flex h-9 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-xs font-bold text-rose-400 transition-colors hover:border-rose-500/60 hover:text-white"
                >
                  {group}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>PulseBridge · Clinical Blood Dispatch Network</span>
          <span>Always verify donor eligibility with hospital staff.</span>
        </div>
      </div>
    </footer>
  );
}
