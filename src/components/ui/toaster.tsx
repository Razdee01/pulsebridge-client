"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      theme="light"
      closeButton
      duration={4500}
      offset={{ top: 80, right: 20 }}
      mobileOffset={{ top: 72, right: 12 }}
      toastOptions={{
        closeButtonAriaLabel: "Dismiss notification",
        classNames: {
          toast:
            "group !rounded-2xl !border !border-rose-100 !bg-white !p-4 !font-sans !text-slate-900 !shadow-[0_18px_45px_-20px_rgba(15,23,42,0.38)]",
          title: "!text-sm !font-bold !tracking-tight !text-slate-950",
          description: "!text-xs !leading-relaxed !text-slate-600",
          icon: "!text-rose-600",
          success: "!border-emerald-200",
          error: "!border-rose-200",
          info: "!border-amber-200",
          warning: "!border-amber-200",
          closeButton:
            "!border-rose-100 !bg-white !text-slate-500 hover:!bg-rose-50 hover:!text-rose-700",
        },
      }}
    />
  );
}
