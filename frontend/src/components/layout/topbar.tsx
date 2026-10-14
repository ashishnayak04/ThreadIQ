"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Settings as SettingsIcon, UserRound } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "@/components/layout/sidebar";
import { useLogout } from "@/lib/hooks/use-auth";
import { useAuthStore } from "@/lib/store/auth";
import { initials } from "@/lib/utils";

export function Topbar() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const [navOpen, setNavOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-4 sm:px-6 lg:hidden">
      <div className="flex items-center gap-3">
        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetTrigger asChild>
            <button
              aria-label="Open navigation"
              className="p-2 border border-[#E5E0D8] text-[#141312] hover:bg-[#E5E0D8]/40"
            >
              <Menu className="size-4" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 bg-[#FAF8F5] border-r border-[#E5E0D8]">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <Sidebar onNavigate={() => setNavOpen(false)} />
          </SheetContent>
        </Sheet>
        <Link href="/dashboard" aria-label="ThreadIQ dashboard">
          <Logo wordmarkClassName="text-base" />
        </Link>
      </div>

      {user ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="border border-[#E5E0D8] p-1 focus-visible:outline-none"
              aria-label="Account menu"
            >
              <Avatar className="size-7 rounded-none">
                {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.firstName} /> : null}
                <AvatarFallback className="bg-[#141312] text-[#FAF8F5] text-[10px] font-bold rounded-none">
                  {initials(user.firstName, user.lastName)}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 p-1.5 border-[#E5E0D8] bg-[#FAF8F5] shadow-sm rounded-none">
            <DropdownMenuLabel className="px-3 py-2">
              <p className="text-xs font-semibold text-[#141312]">{user.firstName} {user.lastName}</p>
              <p className="text-[10px] font-mono text-[#6B665F]">{user.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-[#E5E0D8]" />
            <DropdownMenuItem onClick={() => router.push("/profile")} className="text-xs cursor-pointer">
              <UserRound className="size-4 mr-2" />
              Style Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")} className="text-xs cursor-pointer">
              <SettingsIcon className="size-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-[#E5E0D8]" />
            <DropdownMenuItem
              className="text-xs text-[#9E2A1B] focus:bg-[#9E2A1B]/10 focus:text-[#9E2A1B] cursor-pointer"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              <LogOut className="size-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </header>
  );
}
