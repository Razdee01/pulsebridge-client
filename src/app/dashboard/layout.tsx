"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { useSession } from "@/lib/auth-client"; 
import {
  Sheet,
  
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
type NavItem = {
  label: string;
  href: string;
  roles: Array<"donor" | "volunteer" | "admin">;
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard Home",
    href: "/dashboard",
    roles: ["donor", "volunteer", "admin"],
  },
  {
    label: "My Requests",
    href: "/dashboard/my-donation-requests",
    roles: ["donor", "admin"],
  },
  {
    label: "Create Request",
    href: "/dashboard/requests/new",
    roles: ["donor", "admin"],
  },
  {
    label: "Profile",
    href: "/dashboard/profile",
    roles: ["donor", "volunteer", "admin"],
  },
  // Add volunteer/admin routes here as you build them
];

function SidebarLinks({
  role,
  pathname,
  onNavigate,
}: {
  role: "donor" | "volunteer" | "admin";
  pathname: string;
  onNavigate?: () => void;
}) {
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  // Default to "donor" until your session/profile exposes role
  const role =
    (session?.user as { role?: "donor" | "volunteer" | "admin" } | undefined)
      ?.role ?? "donor";

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] text-slate-900">
      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white p-4 md:block">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Dashboard
          </p>
          <SidebarLinks role={role} pathname={pathname} />
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          {/* Mobile Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
            <span className="text-sm font-semibold text-slate-900">
              Dashboard
            </span>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                className={buttonVariants({ variant: "outline", size: "icon" })}
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64">
                <SheetHeader>
                  <SheetTitle>Dashboard</SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  <SidebarLinks
                    role={role}
                    pathname={pathname}
                    onNavigate={() => setOpen(false)}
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
