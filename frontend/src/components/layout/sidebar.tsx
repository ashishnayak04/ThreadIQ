"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Settings as SettingsIcon } from "lucide-react";

import {
  BOTTOM_NAV,
  PRIMARY_NAV,
  SECONDARY_NAV,
} from "@/components/layout/nav-items";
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
import { useLogout } from "@/lib/hooks/use-auth";
import { useAuthStore } from "@/lib/store/auth";
import { cn, initials } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/try-on" ? pathname === href : pathname.startsWith(href);
}

function NavLink({
  href,
  label,
  icon: Icon,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: (typeof PRIMARY_NAV)[number]["icon"];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = isActive(pathname, href);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "group relative flex min-h-11 items-center justify-between border-b px-0 py-2 text-sm transition-colors lg:min-h-8",
        active
          ? "border-[#141312] text-[#141312] font-medium"
          : "border-transparent text-[#6B665F] hover:text-[#141312]",
      )}
      aria-current={active ? "page" : undefined}
    >
      <div className="flex items-center gap-3">
        <Icon
          className={cn(
            "hidden size-4 shrink-0 transition-colors",
            active
              ? "text-[#FAF8F5]"
              : "text-[#6B665F] group-hover:text-[#141312]",
          )}
          strokeWidth={active ? 2 : 1.75}
        />
        <span>{label}</span>
      </div>
    </Link>
  );
}

function UserMenu() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex w-full items-center gap-3 p-2 text-left transition-colors hover:bg-[#E5E0D8]/40 focus-visible:outline-none"
        >
          <Avatar className="size-8 border border-[#E5E0D8] rounded-none">
            {user.avatarUrl ? (
              <AvatarImage src={user.avatarUrl} alt={user.firstName} />
            ) : null}
            <AvatarFallback className="bg-[#141312] text-[#FAF8F5] font-bold text-xs rounded-none">
              {initials(user.firstName, user.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#141312]">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-[10px] text-[#6B665F] font-mono">
              {user.email}
            </p>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-60 p-1.5 border-[#E5E0D8] bg-[#FAF8F5] shadow-sm rounded-none"
      >
        <DropdownMenuLabel className="px-3 py-2">
          <p className="text-xs font-semibold text-[#141312]">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-[10px] font-mono text-[#6B665F]">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[#E5E0D8]" />
        <DropdownMenuItem
          onClick={() => router.push("/settings")}
          className="text-xs cursor-pointer"
        >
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
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full w-full flex-col bg-[#FAF8F5]">
      <div className="px-8 pb-10 pt-8">
        <Link
          href="/try-on"
          onClick={onNavigate}
          aria-label="ThreadIQ Studio"
          className="block"
        >
          <Logo />
        </Link>
      </div>

      <nav
        className="flex-1 space-y-1 overflow-y-auto px-8 no-scrollbar"
        aria-label="Primary"
      >
        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={onNavigate} />
          ))}
        </div>

        <div className="space-y-1">
          {SECONDARY_NAV.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <div className="border-t border-[#E5E0D8] p-3 bg-[#FAF8F5]">
        <UserMenu />
      </div>
    </div>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E0D8] bg-[#FAF8F5] lg:hidden shadow-sm"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
        {BOTTOM_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => router.push(item.href)}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-1 text-[10px] font-mono font-bold uppercase tracking-wider transition-colors",
                active
                  ? "text-[#141312]"
                  : "text-[#6B665F] hover:text-[#141312]",
              )}
              aria-current={active ? "page" : undefined}
            >
              <item.icon className="size-4" strokeWidth={active ? 2.2 : 1.75} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
