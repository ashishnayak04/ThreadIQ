"use client";

import { useGsapReveal } from "./motion/gsap-motion";
import { Section } from "@/components/landing/section";

const STEPS = [
  {
    step: "01",
    phase: "QUICK 2-MINUTE SETUP",
    title: "Create Your Style Profile",
    description:
      "Tell ThreadIQ a few basics: your favorite colors, fit preferences (relaxed, slim, oversized), your budget range, and the occasions you dress for most often.",
    details: ["Select your favorite colors & aesthetics", "Set your comfortable budget range", "Add pieces you already love wearing"],
  },
  {
    step: "02",
    phase: "NATURAL CONVERSATION",
    title: "Ask For An Outfit Any Time",
    description:
      "Whenever you need an outfit, just ask naturally. 'What should I wear to a dinner in 60° weather?' or 'Help me style these black boots for work.'",
    details: ["Occasion & weather aware", "Understands dress codes & formality", "Responds in under two seconds"],
  },
  {
    step: "03",
    phase: "INSTANT RESULTS",
    title: "Get A Complete, Head-To-Toe Look",
    description:
      "Receive a structured outfit recommendation with top, bottom, outer layers, shoes, and accessories — complete with clear advice on why they match.",
    details: ["Complete piece-by-piece breakdown", "Matching color swatches", "One-click save to your favorites"],
  },
];

export function HowItWorks() {
  const containerRef = useGsapReveal();

  return (
    <div id="how-it-works" ref={containerRef}>
      <Section
        eyebrow="HOW IT WORKS"
        title="Three simple steps to getting dressed with zero stress."
        description="No complicated quizzes or fashion degrees needed. Just quick, personalized styling when you need it."
      >
        <div className="grid grid-cols-1 border-t border-l border-[#E5E0D8] lg:grid-cols-3">
          {STEPS.map((item) => (
            <div
              key={item.step}
              data-gsap="fade-up"
              className="relative border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-8 sm:p-10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
                  <span className="font-display text-4xl font-bold text-[#141312]">
                    {item.step}
                  </span>
                  <span className="text-[10px] font-mono font-bold tracking-wider text-[#6B665F] uppercase">
                    {item.phase}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-2xl font-bold text-[#141312]">
                  {item.title}
                </h3>
                <p className="mt-4 text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
                  {item.description}
                </p>
              </div>

              <div className="mt-8 border-t border-[#E5E0D8]/60 pt-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#8C867D] mb-2 font-semibold">
                  What happens:
                </p>
                <ul className="space-y-1.5 text-xs text-[#141312]">
                  {item.details.map((detail) => (
                    <li key={detail} className="flex items-center gap-2 font-medium">
                      <span className="size-1.5 bg-[#141312]" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
