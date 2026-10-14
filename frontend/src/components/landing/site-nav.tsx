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
