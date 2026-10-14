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
      { label: "Style Profile", href: "/profile" },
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
