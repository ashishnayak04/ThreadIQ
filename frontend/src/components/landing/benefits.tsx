"use client";

import { useGsapReveal } from "./motion/gsap-motion";
import { Section } from "@/components/landing/section";
import { Briefcase, GraduationCap, HeartHandshake, Sparkles } from "lucide-react";

const AUDIENCES = [
  {
    icon: Briefcase,
    role: "Busy Professionals",
    title: "Look sharp in meetings without morning stress.",
    description:
      "Get polished, office-ready and client-appropriate outfits in seconds so you start every workday feeling confident.",
  },
  {
    icon: GraduationCap,
    role: "Students & Young Grads",
    title: "Level up your wardrobe on a real budget.",
    description:
      "Transition from casual student clothes to internships, interviews, and social events without breaking the bank.",
  },
  {
    icon: Sparkles,
    role: "Style Explorers",
    title: "Discover what genuinely looks best on you.",
    description:
      "Experiment with new silhouettes, color combinations, and layers with thoughtful guidance from your AI stylist.",
  },
  {
    icon: HeartHandshake,
    role: "Capsule Wardrobe Fans",
    title: "Get 30+ outfits out of fewer, better clothes.",
    description:
      "Maximize the versatility of your existing clothes, reduce closet clutter, and stop buying items you only wear once.",
  },
];

export function Benefits() {
  const containerRef = useGsapReveal();

  return (
    <div ref={containerRef}>
      <Section
        eyebrow="WHO IT'S FOR"
        title="Designed for anyone who wants to dress well with zero hassle."
        description="Whether you love fashion or dread picking out clothes, ThreadIQ gives you reliable, personalized styling advice."
      >
        <div className="grid grid-cols-1 border-t border-l border-[#E5E0D8] sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((item) => (
            <div
              key={item.role}
              data-gsap="fade-up"
              className="relative border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-8 flex flex-col justify-between transition-colors hover:bg-[#F2ECE1]"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6B665F]">
                  <item.icon className="size-4 text-[#141312]" />
                  <span>{item.role}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#141312] leading-snug">
                  {item.title}
                </h3>
                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 border-t border-[#E5E0D8]/60 pt-3 text-[11px] font-semibold text-[#141312]">
                ✓ Tailored Recommendations
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
