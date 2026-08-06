"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Settings as SettingsIcon, Sparkles, UserRound } from "lucide-react";

import { BOTTOM_NAV, PRIMARY_NAV, SECONDARY_NAV } from "@/components/layout/nav-items";
import { Logo } from "@/components/shared/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCreateSession } from "@/lib/hooks/use-chat";
import { useLogout } from "@/lib/hooks/use-auth";
import { useAuthStore } from "@/lib/store/auth";
import { cn, initials } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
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
        "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-sage-100 text-sage-900"
          : "text-sand-700 hover:bg-sand-100 hover:text-foreground",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="size-[1.15rem] shrink-0" strokeWidth={1.75} />
      {label}
    </Link>
  );
}

function NewConversationButton({
  onNavigate,
  fullWidth = true,
}: {
  onNavigate?: () => void;
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const createSession = useCreateSession();

  const handleNew = () => {
    createSession.mutate(undefined, {
      onSuccess: (data) => {
        router.push(`/stylist/${data.session.id}`);
        onNavigate?.();
      },
    });
  };

  return (
    <Button
      onClick={handleNew}
      disabled={createSession.isPending}
      className={cn(fullWidth ? "w-full" : "")}
    >
      <Sparkles className="size-4" />
      {createSession.isPending ? "Starting…" : "New conversation"}
    </Button>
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
          className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="size-9">
            {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.firstName} /> : null}
            <AvatarFallback>{initials(user.firstName, user.lastName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/profile")}>
          <UserRound className="size-4" />
          Style profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/settings")}>
          <SettingsIcon className="size-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-2 pt-6">
        <Link href="/dashboard" onClick={onNavigate} aria-label="ThreadIQ dashboard">
          <Logo />
        </Link>
      </div>

      <div className="px-3 pt-4">
        <NewConversationButton onNavigate={onNavigate} />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-6" aria-label="Primary">
        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={onNavigate} />
          ))}
        </div>
        <div className="space-y-1">
          <p className="px-3.5 pb-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-sand-400">
            You
          </p>
          {SECONDARY_NAV.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <div className="border-t border-border p-3">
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/90 backdrop-blur-xl lg:hidden"
      aria-label="Primary"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {BOTTOM_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => router.push(item.href)}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[0.6875rem] font-medium transition-colors",
                active ? "text-sage-700" : "text-sand-500 hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              <item.icon className="size-[1.15rem]" strokeWidth={active ? 2 : 1.75} />
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
