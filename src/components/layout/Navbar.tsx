"use client";

import { authClient, useSession } from "@/lib/auth-client";
import { clearJwtToken } from "@/lib/jwt";
import { FUNDING_ROUTE } from "@/lib/routes";
import { UserAvatar } from "@/components/ui/user-avatar";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const NAV_LINKS = [
  { href: "/requests", label: "Requests" },
  { href: FUNDING_ROUTE, label: "Funding", requiresAuth: true },
  { href: "/find-donor", label: "Find a Donor" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const visibleNavLinks = NAV_LINKS.filter(
    (link) => !link.requiresAuth || Boolean(session?.user),
  );

  async function handleSignOut() {
    try {
      setSigningOut(true);
      setMenuOpen(false);
      setUserMenuOpen(false);
      clearJwtToken();
      const { error } = await authClient.signOut();
      if (error) {
        toast.error("Sign out issue", {
          description:
            error.message || "We could not close your server session.",
        });
      } else {
        toast.success("Signed out", {
          description: "You have been securely signed out.",
        });
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Sign out failed", {
        description: "Please try signing out again.",
      });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-950"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600" />
          PulseBridge
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {visibleNavLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? "text-rose-600"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {isPending ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" />
          ) : session?.user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2 rounded-lg border border-transparent px-1.5 py-1 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <UserAvatar
                  name={session.user.name}
                  email={session.user.email}
                  image={session.user.image}
                  size="sm"
                />
                <span className="hidden max-w-36 truncate sm:inline">
                  {session.user.name || session.user.email}
                </span>
                <span aria-hidden="true" className="text-xs text-slate-500">
                  ▾
                </span>
              </button>
              {userMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close user menu"
                    tabIndex={-1}
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
                  >
                    <Link
                      href="/dashboard"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="block w-full px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {signingOut ? "Signing out..." : "Logout"}
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Register
              </Link>
            </>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 md:hidden"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {visibleNavLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-rose-50 text-rose-600"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
