"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut,
  Settings as SettingsIcon,
  Camera,
} from "lucide-react";

import { BOTTOM_NAV, PRIMARY_NAV, SECONDARY_NAV } from "@/components/layout/nav-items";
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
        "group relative flex items-center justify-between px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors",
        active
          ? "bg-[#141312] text-[#FAF8F5]"
          : "text-[#6B665F] hover:bg-[#E5E0D8]/40 hover:text-[#141312]",
      )}
      aria-current={active ? "page" : undefined}
    >
      <div className="flex items-center gap-3">
        <Icon
          className={cn(
            "size-4 shrink-0 transition-colors",
            active ? "text-[#FAF8F5]" : "text-[#6B665F] group-hover:text-[#141312]",
          )}
          strokeWidth={active ? 2 : 1.75}
        />
        <span>{label}</span>
      </div>

      {active && (
        <span className="size-1.5 bg-[#FAF8F5]" />
      )}
    </Link>
  );
}

function StartStudioButton({
  onNavigate,
  fullWidth = true,
}: {
  onNavigate?: () => void;
  fullWidth?: boolean;
}) {
  const router = useRouter();

  return (
    <button
      onClick={() => {
        router.push("/try-on");
        onNavigate?.();
      }}
      className={cn(
        "flex items-center justify-center gap-2 border border-[#141312] bg-[#141312] px-4 py-3 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422]",
        fullWidth ? "w-full" : "",
      )}
    >
      <Camera className="size-3.5" />
      <span>Open Camera Studio</span>
    </button>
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
          className="flex w-full items-center gap-3 p-2 text-left transition-colors hover:bg-[#E5E0D8]/40 focus-visible:outline-none"
        >
          <Avatar className="size-8 border border-[#E5E0D8] rounded-none">
            {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.firstName} /> : null}
            <AvatarFallback className="bg-[#141312] text-[#FAF8F5] font-bold text-xs rounded-none">
              {initials(user.firstName, user.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#141312]">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-[10px] text-[#6B665F] font-mono">{user.email}</p>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60 p-1.5 border-[#E5E0D8] bg-[#FAF8F5] shadow-sm rounded-none">
        <DropdownMenuLabel className="px-3 py-2">
          <p className="text-xs font-semibold text-[#141312]">{user.firstName} {user.lastName}</p>
          <p className="text-[10px] font-mono text-[#6B665F]">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[#E5E0D8]" />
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
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-[#FAF8F5] border-r border-[#E5E0D8]">
      <div className="px-6 pb-2 pt-6 border-b border-[#E5E0D8]/60">
        <Link href="/try-on" onClick={onNavigate} aria-label="ThreadIQ Studio" className="block">
          <Logo />
        </Link>
        <p className="mt-2 text-[10px] font-mono tracking-widest text-[#6B665F] uppercase">
          TRY-ON STUDIO
        </p>
      </div>

      <div className="p-4 border-b border-[#E5E0D8]/60">
        <StartStudioButton onNavigate={onNavigate} />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto p-4 no-scrollbar" aria-label="Primary">
        <div className="space-y-1">
          <p className="px-3 pb-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-[#8C867D]">
            Navigation
          </p>
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={onNavigate} />
          ))}
        </div>

        <div className="space-y-1 pt-4 border-t border-[#E5E0D8]/60">
          <p className="px-3 pb-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-[#8C867D]">
            Personalization
          </p>
          {SECONDARY_NAV.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      {/* Atelier System Status */}
      <div className="mx-4 mb-3 border border-[#E5E0D8] bg-[#F2ECE1] p-3 text-[10px] font-mono text-[#524F4A]">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#141312] uppercase">YOUR TRY-ON STUDIO</span>
          <span className="size-1.5 bg-[#141312]" />
        </div>
        <p className="mt-1 text-[#6B665F]">Camera preview & photo try-on</p>
      </div>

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
                active ? "text-[#141312]" : "text-[#6B665F] hover:text-[#141312]",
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
