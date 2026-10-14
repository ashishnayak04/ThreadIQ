"use client";

import { useState } from "react";
import { useGsapReveal } from "./motion/gsap-motion";
import { Section } from "@/components/landing/section";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";

const FAQS = [
  {
    index: "01",
    question: "How does ThreadIQ work?",
    answer:
      "You create a quick style profile specifying your gender, age group, favorite colors, budget range, and daily occasions. Then, you can chat with your personal AI stylist anytime. Tell it where you're going or what you need, and it recommends complete, matching outfits with clear explanations.",
  },
  {
    index: "02",
    question: "Is ThreadIQ free to use?",
    answer:
      "Yes! You can create an account, customize your style profile, and have unlimited styling conversations completely free.",
  },
  {
    index: "03",
    question: "Do I need any fashion knowledge to use this?",
    answer:
      "Not at all. ThreadIQ is specifically designed for people who want to look great without having to study fashion trends. It explains why pieces match so you learn effortlessly as you go.",
  },
  {
    index: "04",
    question: "Can I use clothes I already own?",
    answer:
      "Yes! In your profile and chat, you can tell ThreadIQ about your favorite staple items (like your go-to jacket, jeans, or boots) and ask it to build new, fresh outfits around them.",
  },
  {
    index: "05",
    question: "Is my personal profile data private?",
    answer:
      "Yes. Your style preferences, sizing, and chat history are strictly private to your account and never shared or sold to advertisers.",
  },
];

export function Faq() {
  const containerRef = useGsapReveal();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <div id="faq" ref={containerRef}>
      <Section
        eyebrow="FREQUENTLY ASKED QUESTIONS"
        title="Everything you need to know."
        description="Got questions? We have answers. If you need anything else, feel free to sign up and ask your stylist."
      >
        <div data-gsap="fade-up" className="border-t border-[#E5E0D8] divide-y divide-[#E5E0D8]">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.index} className="transition-colors hover:bg-[#F2ECE1]/40">
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="flex w-full items-center justify-between p-6 sm:p-8 text-left focus-visible:outline-none"
                >
                  <div className="flex items-center gap-4 sm:gap-6">
                    <span className="font-mono text-xs font-bold text-[#8C867D]">
                      [{faq.index}]
                    </span>
                    <span className="font-display text-lg sm:text-xl font-bold text-[#141312]">
                      {faq.question}
                    </span>
                  </div>
                  <div className="flex size-7 shrink-0 items-center justify-center border border-[#141312] text-[#141312]">
                    {isOpen ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-8 sm:px-8 sm:pb-8 pt-0 pl-14 sm:pl-20 text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans max-w-3xl">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
