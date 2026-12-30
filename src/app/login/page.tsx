"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { syncUserProfile } from "@/lib/sync-user";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleEmailLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { error: authError } = await authClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: "/dashboard",
      });

      if (authError) {
        const message = authError.message || "Invalid email or password.";
        setError(message);
        toast.error("Sign in failed", { description: message });
        return;
      }

      await syncUserProfile();
      toast.success("Signed in", {
        description: "Welcome back to PulseBridge.",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      const message = "Could not sign in right now. Please try again.";
      setError(message);
      toast.error("Sign in failed", { description: message });
    } finally {
      setSubmitting(false);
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
                Every minute counts when a ward waits on cross-match.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Sign in to manage active commitments, post verified hospital
                requests, and keep your donor availability current.
              </p>
            </div>

            <div className="mt-10 space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">Dispatch reminder</p>
              <ul className="space-y-1.5 text-slate-600">
                <li>• District & upazila alerts without noise</li>
                <li>• Session-backed profile sync with MongoDB</li>
                <li>• Final lab cross-matching stays with hospital staff</li>
              </ul>
            </div>
          </aside>

          <section className="bg-white p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="mx-auto max-w-md">
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
                Member Sign In
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                Welcome back
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                New here?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-rose-600 hover:underline"
                >
                  Create a donor account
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

              <form onSubmit={handleEmailLogin} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Email address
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
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
                >
                  {submitting ? "Signing in..." : "Sign in to PulseBridge"}
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
