# Application layouts
## frontend/src/components/layout/app-shell.tsx

```tsx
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
          <main className={immersive ? "" : "mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10"}>
            {children}
          </main>
        </div>

        <BottomNav />
      </div>
    </RequireAuth>
  );
}

```

## frontend/src/components/layout/require-auth.tsx

```tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Spinner } from "@/components/shared/spinner";
import { useAuthStore } from "@/lib/store/auth";
import { useMounted } from "@/lib/hooks/use-mounted";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const mounted = useMounted();
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (!mounted) return;
    if (status === "unauthenticated") {
      router.replace("/login?next=" + encodeURIComponent(window.location.pathname));
    }
  }, [mounted, status, router]);

  useEffect(() => {
    const onSessionExpired = (event: Event) => {
      const next = (event as CustomEvent<string>).detail ?? window.location.pathname;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    };
    window.addEventListener("threadiq:session-expired", onSessionExpired);
    return () => window.removeEventListener("threadiq:session-expired", onSessionExpired);
  }, [router]);

  if (!mounted || status !== "authenticated") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-6 text-sage-600" />
      </div>
    );
  }

  return <>{children}</>;
}

```

## frontend/src/components/layout/sidebar.tsx

```tsx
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

```

## frontend/src/components/layout/topbar.tsx

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Settings as SettingsIcon } from "lucide-react";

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
        <Link href="/try-on" aria-label="ThreadIQ Studio">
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

```

## frontend/src/app/layout.tsx

```tsx
import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Providers } from "@/providers";
import { PwaRegister } from "@/components/shared/pwa-register";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans-body",
  subsets: ["latin"],
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const playfair = Playfair_Display({
  variable: "--font-display-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  themeColor: "#5C6B52",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "ThreadIQ — AI Personal Fashion Intelligence",
    template: "%s · ThreadIQ",
  },
  description:
    "ThreadIQ is an AI-powered personal fashion intelligence platform that learns your taste, occasions, and budget to deliver curated styling and outfit confidence.",
  keywords: [
    "fashion intelligence",
    "AI stylist",
    "personal styling",
    "outfit recommendations",
    "capsule wardrobe",
    "color analysis",
  ],
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ThreadIQ",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-icon.png",
  },
  metadataBase: new URL("http://localhost:3000"),
  openGraph: {
    title: "ThreadIQ — AI Personal Fashion Intelligence",
    description:
      "A luxury fashion intelligence platform. Converse naturally with your AI stylist, discover curated looks, and elevate your personal style.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-background text-foreground selection:bg-[#141312] selection:text-[#FAF8F5] font-sans">
        <Providers>
          {children}
          <PwaRegister />
        </Providers>
      </body>
    </html>
  );
}

```

## frontend/src/app/(app)/layout.tsx

```tsx
import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

```

## frontend/src/components/landing/site-nav.tsx

```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, ArrowRight } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#comparison", label: "Why ThreadIQ" },
  { href: "#reviews", label: "Reviews" },
  { href: "#faq", label: "FAQ" },
];

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E5E0D8]"
          : "bg-[#FAF8F5] border-b border-[#E5E0D8]"
      )}
    >
      {/* Top Metadata Bar */}
      <div className="hidden border-b border-[#E5E0D8] px-6 py-1.5 md:flex items-center justify-between text-[10px] font-mono tracking-widest text-[#6B665F] uppercase">
        <span>SS26 / ISSUE 01 — PERSONAL FASHION INTELLIGENCE</span>
        <span className="flex items-center gap-2">
          <span className="size-1.5 bg-[#141312]" />
          PARIS · MILAN · TOKYO · NYC
        </span>
      </div>

      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
        <Link href="/" aria-label="ThreadIQ home" className="flex items-center group">
          <Logo />
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs font-semibold uppercase tracking-widest text-[#6B665F] transition-colors hover:text-[#141312]"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-4 lg:flex">
          <Link
            href="/login"
            className="text-xs font-semibold uppercase tracking-widest text-[#141312] hover:opacity-70 transition-opacity"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-[#141312] px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#FAF8F5] transition-all hover:bg-[#262422]"
          >
            <span>Enter Atelier</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {/* Mobile Menu */}
        <div className="lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <button
                aria-label="Open navigation"
                className="p-2 border border-[#E5E0D8] text-[#141312] hover:bg-[#E5E0D8]/40 transition-colors"
              >
                <Menu className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 bg-[#FAF8F5] border-l border-[#E5E0D8] p-6 pt-12">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <div className="flex flex-col gap-6">
                <div className="pb-4 border-b border-[#E5E0D8]">
                  <Logo />
                  <p className="mt-2 text-[10px] font-mono tracking-widest text-[#6B665F] uppercase">
                    SS26 / ISSUE 01
                  </p>
                </div>
                <div className="flex flex-col gap-4">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="text-sm font-semibold uppercase tracking-widest text-[#141312] hover:opacity-70 transition-opacity"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
                <div className="mt-6 flex flex-col gap-3 border-t border-[#E5E0D8] pt-6">
                  <Link
                    href="/login"
                    className="flex justify-center border border-[#141312] py-3 text-xs font-semibold uppercase tracking-widest text-[#141312]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="flex items-center justify-center gap-2 bg-[#141312] py-3 text-xs font-semibold uppercase tracking-widest text-[#FAF8F5]"
                  >
                    <span>Enter Atelier</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}

```

## frontend/src/components/landing/site-footer.tsx

```tsx
"use client";

import Link from "next/link";
import { Logo } from "@/components/shared/logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How It Works", href: "#how-it-works" },
      { label: "Why ThreadIQ", href: "#comparison" },
      { label: "User Reviews", href: "#reviews" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign Up Free", href: "/register" },
      { label: "Sign In", href: "/login" },
      { label: "My Saved Looks", href: "/looks" },
      { label: "Try-On Studio", href: "/try-on" },
    ],
  },
  {
    title: "Help & FAQ",
    links: [
      { label: "Frequently Asked Questions", href: "#faq" },
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
      { label: "Contact Support", href: "#" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E5E0D8] bg-[#FAF8F5] text-[#141312]">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <Logo />
              <p className="mt-4 max-w-sm text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
                The personal AI fashion stylist that learns your taste, fits your budget, and helps you
                dress with confidence every single day.
              </p>
            </div>

            <div className="mt-8 pt-4 border-t border-[#E5E0D8] text-xs text-[#6B665F]">
              <span>ThreadIQ — Personal Fashion Intelligence Platform</span>
            </div>
          </div>

          {/* Links Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="text-xs font-mono font-bold tracking-wider text-[#141312] uppercase mb-4">
                  {column.title}
                </h3>
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-xs text-[#524F4A] transition-colors hover:text-[#141312]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 flex flex-col gap-4 border-t border-[#E5E0D8] pt-8 sm:flex-row sm:items-center sm:justify-between text-xs text-[#8C867D]">
          <p>© {new Date().getFullYear()} ThreadIQ. All rights reserved.</p>
          <p>
            Made for people who want to look great without the guesswork.
          </p>
        </div>
      </div>
    </footer>
  );
}

```

## frontend/src/components/shared/logo.tsx

```tsx
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-7 items-center justify-center bg-[#141312] text-[#FAF8F5] font-serif text-sm font-bold tracking-tighter select-none",
        className
      )}
      aria-hidden="true"
    >
      TQ
    </span>
  );
}

export function Logo({
  className,
  wordmarkClassName,
}: {
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-lg font-bold tracking-widest text-[#141312] uppercase",
          wordmarkClassName
        )}
      >
        ThreadIQ
      </span>
    </span>
  );
}

```