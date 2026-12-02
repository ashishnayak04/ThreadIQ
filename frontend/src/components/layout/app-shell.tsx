"use client";

import { usePathname } from "next/navigation";

import { BottomNav, Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { RequireAuth } from "@/components/layout/require-auth";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // The stylist page has its own immersive shell.
  const immersive = pathname.startsWith("/stylist");

  return (
    <RequireAuth>
      <div className="min-h-dvh">
        <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:border-r lg:border-border lg:bg-sand-50/60">
          <Sidebar />
        </div>

        <Topbar />

        <div className={immersive ? "lg:pl-64" : "pb-20 lg:pb-0 lg:pl-64"}>
          <main
            className={
              immersive
                ? ""
                : "mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-12 lg:py-10"
            }
          >
            {children}
          </main>
        </div>

        <BottomNav />
      </div>
    </RequireAuth>
  );
}
