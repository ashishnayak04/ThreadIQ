"use client";

import { useGsapReveal } from "./motion/gsap-motion";
import { Section } from "@/components/landing/section";

const COMPARISONS = [
  {
    feature: "Remembers Your Personal Style",
    generic: "Forgets who you are every time you start a new chat. You have to re-explain your taste over and over.",
    threadiq: "Saves your style profile, sizing, favorite colors, and past feedback so every recommendation gets better.",
  },
  {
    feature: "Complete, Matching Outfits",
    generic: "Gives vague bullet points like 'wear a blazer and pants' without considering how pieces actually look together.",
    threadiq: "Builds complete, coordinated head-to-toe looks with exact cuts, matching shoes, and color swatches.",
  },
  {
    feature: "Strict Budget Protection",
    generic: "Suggests random designer items or ignores your spending comfort level entirely.",
    threadiq: "Always tailors suggestions to your selected price bracket (budget-friendly, mid-range, or investment staples).",
  },
  {
    feature: "Builds on Clothes You Already Own",
    generic: "Has zero awareness of what you own, leading to unnecessary shopping and cluttered closets.",
    threadiq: "Remixes your existing wardrobe staples so you get maximum versatility out of the clothes you already have.",
  },
];

export function Intelligence() {
  const containerRef = useGsapReveal();

  return (
    <div id="comparison" ref={containerRef}>
      <Section
        eyebrow="WHY IT'S DIFFERENT"
        title="Why use ThreadIQ instead of a regular chatbot?"
        description="General AI chatbots give generic advice. ThreadIQ is purpose-built to act as your dedicated personal fashion assistant."
      >
        <div data-gsap="fade-up" className="border border-[#141312] bg-[#FAF8F5]">
          {/* Table Header */}
          <div className="grid grid-cols-12 border-b border-[#141312] bg-[#141312] text-[#FAF8F5] p-4 sm:p-5 text-xs font-mono tracking-wider uppercase">
            <div className="col-span-12 sm:col-span-3 font-bold">CAPABILITY</div>
            <div className="hidden sm:block col-span-4 text-[#8C867D]">GENERIC AI CHATBOTS</div>
            <div className="hidden sm:block col-span-5 text-[#FAF8F5] font-bold">
              ★ THREADIQ PERSONAL STYLIST
            </div>
          </div>

          {/* Table Rows */}
          <div className="divide-y divide-[#E5E0D8]">
            {COMPARISONS.map((row, idx) => (
              <div
                key={row.feature}
                className="grid grid-cols-12 p-5 sm:p-6 text-xs sm:text-sm transition-colors hover:bg-[#F2ECE1]/60"
              >
                <div className="col-span-12 sm:col-span-3 font-bold text-[#141312] mb-2 sm:mb-0">
                  <span className="font-mono text-xs text-[#8C867D] mr-2">0{idx + 1}.</span>
                  {row.feature}
                </div>
                <div className="col-span-12 sm:col-span-4 text-[#6B665F] font-sans pr-4 mb-3 sm:mb-0">
                  <span className="sm:hidden font-mono text-[10px] uppercase text-[#8C867D] block mb-1 font-bold">
                    Generic Chatbot:
                  </span>
                  {row.generic}
                </div>
                <div className="col-span-12 sm:col-span-5 text-[#141312] font-sans font-medium">
                  <span className="sm:hidden font-mono text-[10px] uppercase text-[#141312] block mb-1 font-bold">
                    ThreadIQ Stylist:
                  </span>
                  {row.threadiq}
                </div>
              </div>
            ))}
          </div>

          {/* Table Footer */}
          <div className="border-t border-[#141312] bg-[#F2ECE1] p-4 sm:p-5 flex flex-wrap items-center justify-between text-xs text-[#524F4A] font-medium">
            <span>Built specifically for fashion, fit, and everyday wardrobe confidence.</span>
            <span className="font-bold text-[#141312]">100% Free To Get Started</span>
          </div>
        </div>
      </Section>
    </div>
  );
}
