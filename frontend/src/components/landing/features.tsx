"use client";

import { useGsapReveal } from "./motion/gsap-motion";
import { Section } from "@/components/landing/section";
import { MessageSquare, Wallet, Shirt, Heart, Sparkles, Compass } from "lucide-react";

const FEATURES_LIST = [
  {
    index: "01",
    icon: MessageSquare,
    tag: "CONVERSATIONAL AI",
    title: "Talks to You Like a Real Stylist",
    description:
      "Just type naturally — 'what should I wear to a wedding in Miami?' or 'style an outfit around these boots' — and get thoughtful, occasion-ready recommendations instantly.",
    highlight: "Natural conversations, zero fashion jargon required",
  },
  {
    index: "02",
    icon: Wallet,
    tag: "BUDGET CONTROL",
    title: "Always Styled to Your Exact Budget",
    description:
      "Whether you're shopping on a student budget, buying investment staples, or mixing high-and-low pieces, ThreadIQ tailors every outfit to your comfort zone.",
    highlight: "Strict price boundaries, no surprise high costs",
  },
  {
    index: "03",
    icon: Shirt,
    tag: "CLOSET FIRST",
    title: "Wear What You Already Own",
    description:
      "Log your favorite wardrobe staples (jackets, jeans, sweaters). ThreadIQ builds fresh combinations using your existing clothes before suggesting new items.",
    highlight: "Maximize your closet, stop wasteful impulse buying",
  },
  {
    index: "04",
    icon: Heart,
    tag: "MEMORY & LEARNING",
    title: "Remembers Your Tastes & Preferences",
    description:
      "Unlike generic chatbots that forget you every time you close the tab, ThreadIQ remembers your favorite colors, fit preferences, and past feedback.",
    highlight: "Learns and gets smarter with every conversation",
  },
  {
    index: "05",
    icon: Compass,
    tag: "STYLE ADVICE",
    title: "Explains Why Every Outfit Works",
    description:
      "Every recommendation includes the stylist's reasoning — explaining how colors harmonize and how cuts balance your silhouette so you learn as you go.",
    highlight: "Builds real confidence in how you dress",
  },
  {
    index: "06",
    icon: Sparkles,
    tag: "PERSONAL LOOKBOOK",
    title: "Save & Organize Your Favorite Looks",
    description:
      "Save looks you love directly into your personal digital lookbook. When you have a busy morning, open your saved looks and get dressed in 30 seconds.",
    highlight: "Zero morning stress or closet staring",
  },
];

export function Features() {
  const containerRef = useGsapReveal();

  return (
    <div id="features" ref={containerRef}>
      <Section
        eyebrow="WHY THREADIQ"
        title="Everything you need to dress with confidence every day."
        description="ThreadIQ combines intelligent styling advice with your personal preferences, so looking great feels completely effortless."
      >
        <div className="grid grid-cols-1 border-t border-l border-[#E5E0D8] md:grid-cols-2 lg:grid-cols-3">
          {FEATURES_LIST.map((feature) => (
            <div
              key={feature.index}
              data-gsap="fade-up"
              className="group relative border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-8 transition-colors duration-300 hover:bg-[#F2ECE1]"
            >
              {/* Header Index */}
              <div className="flex items-center justify-between text-xs font-mono text-[#8C867D]">
                <span className="text-sm font-bold text-[#141312]">[{feature.index}]</span>
                <span className="tracking-wider uppercase font-semibold text-[#6B665F]">
                  {feature.tag}
                </span>
              </div>

              {/* Title & Body */}
              <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-[#141312]">
                {feature.title}
              </h3>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
                {feature.description}
              </p>

              {/* Highlight Tag */}
              <div className="mt-6 border-t border-[#E5E0D8]/60 pt-3">
                <p className="text-[11px] font-medium text-[#141312] flex items-center gap-1.5">
                  <span className="size-1.5 bg-[#141312]" />
                  <span>{feature.highlight}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
