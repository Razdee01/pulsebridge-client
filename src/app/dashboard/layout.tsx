"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu } from "lucide-react";
import { toast } from "sonner";
import { authClient, useSession } from "@/lib/auth-client";
import { clearJwtToken, fetchWithJwt } from "@/lib/jwt";
import { FUNDING_ROUTE } from "@/lib/routes";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type DashboardRole = "donor" | "volunteer" | "admin";

type NavItem = {
  label: string;
  href: string;
  roles: DashboardRole[];
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    roles: ["donor", "volunteer", "admin"],
  },
  {
    label: "My Requests",
    href: "/dashboard/my-donation-requests",
    roles: ["donor"],
  },
  {
    label: "All requests",
    href: "/dashboard/all-blood-donation-request",
    roles: ["volunteer", "admin"],
  },
  {
    label: "Create request",
    href: "/dashboard/create-donation-request",
    roles: ["donor", "volunteer", "admin"],
  },
  {
    label: "Funding",
    href: FUNDING_ROUTE,
    roles: ["donor", "volunteer", "admin"],
  },
  {
    label: "All Users",
    href: "/dashboard/all-users",
    roles: ["admin"],
  },
  {
    label: "Manage Requests",
    href: "/dashboard/admin/requests",
    roles: ["admin"],
  },
  {
    label: "My profile",
    href: "/dashboard/profile",
    roles: ["donor", "volunteer", "admin"],
  },
];

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarLinks({
  role,
  pathname,
  onNavigate,
}: {
  role: DashboardRole;
  pathname: string;
  onNavigate?: () => void;
}) {
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? "bg-rose-50 text-rose-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarUserPanel({
  name,
  email,
  image,
  role,
  signingOut,
  onSignOut,
}: {
  name: string;
  email: string;
  image?: string | null;
  role: DashboardRole;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-2.5">
        <UserAvatar name={name} email={email} image={image} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {name || "User"}
          </p>
          {email && (
            <p className="truncate text-xs text-slate-500">{email}</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-rose-700">
          {role}
        </span>
        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          {signingOut ? "Signing out..." : "Sign Out"}
        </button>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending: sessionLoading } = useSession();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const sessionUserId = session?.user?.id;
  const [profileRole, setProfileRole] = useState<{
    userId: string;
    role: DashboardRole;
  } | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    if (!session?.user) {
      router.replace("/login");
    }
  }, [router, session?.user, sessionLoading]);

  useEffect(() => {
    if (!sessionUserId) return;

    let active = true;

    async function loadRole() {
      try {
        const res = await fetchWithJwt(`${API_URL}/api/users/me`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }
        if (!res.ok) return;

        const json = await res.json().catch(() => null);
        const nextRole = json?.data?.role ?? json?.role;
        if (
          active &&
          (nextRole === "donor" ||
            nextRole === "volunteer" ||
            nextRole === "admin")
        ) {
          setProfileRole({ userId: sessionUserId!, role: nextRole });
        }
      } catch {
        // Fall back to donor navigation if the profile cannot be loaded.
      }
    }

    loadRole();
    return () => {
      active = false;
    };
  }, [router, sessionUserId]);

  const role: DashboardRole =
    sessionUserId && profileRole?.userId === sessionUserId
      ? profileRole.role
      : "donor";

  async function handleSignOut() {
    try {
      setSigningOut(true);
      setOpen(false);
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

  if (!sessionLoading && !session?.user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 text-sm text-slate-600">
        Redirecting to login...
      </div>
    );
  }

  const userName = session?.user?.name || "";
  const userEmail = session?.user?.email || "";
  const userImage = session?.user?.image || null;

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-900">
      <div className="flex w-full">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white p-4 md:flex">
          <div>
            <Link
              href="/"
              className="mb-5 flex items-center gap-2 px-3 text-lg font-bold tracking-tight text-slate-950"
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600" />
              PulseBridge
            </Link>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Dashboard
            </p>
            <SidebarLinks role={role} pathname={pathname} />
          </div>
          <SidebarUserPanel
            name={userName}
            email={userEmail}
            image={userImage}
            role={role}
            signingOut={signingOut}
            onSignOut={handleSignOut}
          />
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          {/* Mobile Header */}
          <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-950"
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600" />
              PulseBridge
            </Link>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                className={buttonVariants({ variant: "outline", size: "icon" })}
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="flex w-72 flex-col">
                <SheetHeader>
                  <SheetTitle>Dashboard</SheetTitle>
                </SheetHeader>
                <div className="mt-4 flex flex-1 flex-col justify-between gap-6">
                  <SidebarLinks
                    role={role}
                    pathname={pathname}
                    onNavigate={() => setOpen(false)}
                  />
                  <SidebarUserPanel
                    name={userName}
                    email={userEmail}
                    image={userImage}
                    role={role}
                    signingOut={signingOut}
                    onSignOut={handleSignOut}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
