"use client";

import { useGsapReveal } from "./motion/gsap-motion";
import { Section } from "@/components/landing/section";

const REVIEWS = [
  {
    quote:
      "I used to stare into my closet every morning paralyzed by indecision. Now I just ask ThreadIQ for my morning schedule and I'm ready to walk out the door in 2 minutes.",
    author: "Maya Patel",
    title: "Product Manager · San Francisco",
    meta: "Saved 24 Favorite Outfits",
  },
  {
    quote:
      "The budget awareness is the best part. It showed me how to style a blazer I bought three years ago into five new looks without spending a dime on new clothes.",
    author: "David Chen",
    title: "Software Engineer · Seattle",
    meta: "Using ThreadIQ for 4 Months",
  },
  {
    quote:
      "I had a summer rooftop wedding with a 'cocktail casual' dress code and had no clue what to wear. ThreadIQ gave me a complete, comfortable look that got compliments all night.",
    author: "Sarah Jenkins",
    title: "Graphic Designer · New York",
    meta: "Occasion: Summer Wedding",
  },
];

export function Testimonials() {
  const containerRef = useGsapReveal();

  return (
    <div id="reviews" ref={containerRef}>
      <Section
        eyebrow="USER REVIEWS"
        title="Loved by people who stopped second-guessing their outfits."
        description="Here is what everyday professionals, students, and style enthusiasts have to say."
      >
        <div className="grid grid-cols-1 border-t border-l border-[#E5E0D8] lg:grid-cols-3">
          {REVIEWS.map((r) => (
            <div
              key={r.author}
              data-gsap="fade-up"
              className="relative border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-8 sm:p-10 flex flex-col justify-between"
            >
              <div>
                <span className="font-serif text-3xl text-[#141312] leading-none select-none">
                  &ldquo;
                </span>
                <blockquote className="mt-2 font-serif italic text-base leading-relaxed text-[#141312]">
                  {r.quote}
                </blockquote>
              </div>

              <div className="mt-8 border-t border-[#E5E0D8] pt-4">
                <p className="font-display text-base font-bold text-[#141312]">{r.author}</p>
                <p className="text-xs text-[#6B665F]">{r.title}</p>
                <p className="mt-2 text-[11px] font-mono text-[#8C867D]">
                  {r.meta}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
