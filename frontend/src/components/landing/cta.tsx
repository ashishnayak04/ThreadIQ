"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useGsapReveal } from "./motion/gsap-motion";

export function Cta() {
  const containerRef = useGsapReveal();

  return (
    <section ref={containerRef} className="py-24 border-b border-[#E5E0D8] bg-[#FAF8F5]">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div
          data-gsap="fade-up"
          className="relative border border-[#141312] bg-[#141312] text-[#FAF8F5] p-10 sm:p-16 lg:p-20 overflow-hidden"
        >
          <div className="max-w-3xl">
            <span className="inline-block bg-[#FAF8F5]/10 border border-[#FAF8F5]/20 px-3 py-1 text-xs font-mono tracking-wider uppercase text-[#FAF8F5] mb-6">
              100% Free · No Credit Card Required
            </span>

            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight text-[#FAF8F5]">
              Ready to take the stress out <br />
              <span className="italic font-serif font-normal text-[#E5DFD5]">of getting dressed?</span>
            </h2>

            <p className="mt-6 max-w-xl text-sm sm:text-base leading-relaxed text-[#B0AAA0] font-sans">
              Create your free style profile in under two minutes. Get instant, tailored outfit
              recommendations for work, weekends, and special events starting today.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="group inline-flex items-center gap-3 bg-[#FAF8F5] px-8 py-4 text-xs font-bold uppercase tracking-widest text-[#141312] transition-all hover:bg-[#E5DFD5]"
              >
                <span>Get Started Free</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center border border-[#FAF8F5]/30 px-7 py-4 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:border-[#FAF8F5]"
              >
                Sign In To Existing Account
              </Link>
            </div>
          </div>

          {/* Value Props Footer */}
          <div className="mt-14 border-t border-[#FAF8F5]/20 pt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium text-[#FAF8F5]">
            <div className="flex items-center gap-2">
              <Check className="size-4 text-[#FAF8F5]" />
              <span>Personalized to your budget</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="size-4 text-[#FAF8F5]" />
              <span>Remembers clothes you own</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="size-4 text-[#FAF8F5]" />
              <span>Instant outfit advice 24/7</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
