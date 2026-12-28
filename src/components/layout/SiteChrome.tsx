"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { BloodDonationChatbot } from "@/components/chat/BloodDonationChatbot";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = Boolean(pathname?.startsWith("/dashboard"));
  const isAuthPage =
    pathname === "/login" || pathname === "/register" || Boolean(pathname?.startsWith("/login/")) || Boolean(pathname?.startsWith("/register/"));

  // The dashboard uses its own sidebar shell and should not show the public
  // top navigation or footer, but keeps the floating chatbot available.
  if (isDashboard) {
    return (
      <>
        {children}
        {!isAuthPage && <BloodDonationChatbot />}
      </>
    );
  }

  return (
    <>
      <Navbar />
      {children}
      <Footer />
      {!isAuthPage && <BloodDonationChatbot />}
    </>
  );
}
