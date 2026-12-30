"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { syncUserProfile } from "@/lib/sync-user";
import type { BloodGroup } from "@/types/donation";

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

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-9.37Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.72-4.96H1.27v3.1A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.27A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.27 6.62l4.01 3.1c.95-2.85 3.6-4.97 6.72-4.97Z"
      />
    </svg>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    try {
      const { error: authError } = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
        callbackURL: "/dashboard",
      });

      if (authError) {
        const message = authError.message || "Could not create your account.";
        setError(message);
        toast.error("Registration failed", { description: message });
        return;
      }

      await syncUserProfile({
        name: trimmedName,
        bloodGroup,
        district: district.trim(),
        upazila: upazila.trim(),
        phone: phone.trim(),
      });

      toast.success("Account created", {
        description: "Welcome to PulseBridge.",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      const message = "Registration failed. Please try again.";
      setError(message);
      toast.error("Registration failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleRegister() {
    setError(null);
    setGoogleLoading(true);

    try {
      const { error: authError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (authError) {
        const message = authError.message || "Google sign-up failed.";
        setError(message);
        toast.error("Google sign-up failed", { description: message });
        setGoogleLoading(false);
      }
    } catch {
      const message = "Could not start Google sign-up.";
      setError(message);
      toast.error("Google sign-up failed", { description: message });
      setGoogleLoading(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-10 lg:py-16">
        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
          <aside className="flex flex-col justify-between border-b border-slate-200 bg-[#f1f5f9] p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-10">
            <div className="space-y-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600 hover:text-rose-700"
              >
                ← Back to PulseBridge
              </Link>
              <h2 className="text-2xl font-bold leading-snug tracking-tight text-slate-950">
                Join the local response list before an emergency hits.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Setting your blood group and district once lets coordinators
                match hospital requests without back-and-forth delays.
              </p>
            </div>

            <div className="mt-10 space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                Quick readiness check
              </p>
              <p>
                18–65 yrs, 50+ kg, hydrated, and photo ID at screening. Lab
                cross-matching is always completed at the hospital.
              </p>
            </div>
          </aside>

          <section className="bg-white p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="mx-auto max-w-lg">
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
                Donor Onboarding
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-rose-600 hover:underline"
                >
                  Sign in
                </Link>
              </p>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleRegister}
                disabled={submitting || googleLoading}
                className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <GoogleIcon />
                {googleLoading
                  ? "Redirecting to Google..."
                  : "Continue with Google"}
              </button>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  or register with details
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <form onSubmit={handleRegister} className="space-y-6">
                <fieldset className="space-y-3">
                  <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    1. Blood group
                  </legend>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {BLOOD_GROUPS.map((group) => {
                      const selected = bloodGroup === group;
                      return (
                        <button
                          key={group}
                          type="button"
                          onClick={() => setBloodGroup(group)}
                          aria-pressed={selected}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            selected
                              ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                          }`}
                        >
                          {group}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="sr-only">Account credentials</legend>
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Full name
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Walid Rahman"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Phone number
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="sr-only">Location</legend>
                  <div>
                    <label
                      htmlFor="district"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      District
                    </label>
                    <input
                      id="district"
                      type="text"
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="Dhaka"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="upazila"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Upazila / Thana
                    </label>
                    <input
                      id="upazila"
                      type="text"
                      required
                      value={upazila}
                      onChange={(e) => setUpazila(e.target.value)}
                      placeholder="Dhanmondi"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>
                </fieldset>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
                >
                  {submitting ? "Creating account..." : "Create donor account"}
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
