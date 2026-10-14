"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Layers, Sparkles, DollarSign, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useGsapHero } from "./motion/gsap-motion";

interface LookDemo {
  id: string;
  category: string;
  title: string;
  occasion: string;
  budget: string;
  pieces: { type: string; name: string; detail: string }[];
  palette: { name: string; hex: string }[];
  stylistReason: string;
}

const DEMO_LOOKS: LookDemo[] = [
  {
    id: "look-01",
    category: "Smart Casual",
    title: "Modern Office & Client Dinner",
    occasion: "Workday · Presentation · After-hours drinks",
    budget: "Mid-Range ($150–$300)",
    pieces: [
      { type: "Jacket", name: "Unstructured Charcoal Blazer", detail: "Versatile, lightweight wool blend" },
      { type: "Top", name: "Crisp Off-White Knit Tee", detail: "Clean neckline, elevates casual fit" },
      { type: "Bottom", name: "Tailored Tapered Chinos", detail: "Comfort stretch in washed olive" },
      { type: "Shoes", name: "Minimalist White Leather Sneakers", detail: "Clean profile, all-day comfort" },
    ],
    palette: [
      { name: "Charcoal", hex: "#2C2A29" },
      { name: "Warm White", hex: "#FAF8F5" },
      { name: "Olive", hex: "#4A4D40" },
    ],
    stylistReason:
      "The tailored blazer brings professional structure, while the knit tee and clean sneakers keep the outfit relaxed and comfortable from 9 AM to dinner.",
  },
  {
    id: "look-02",
    category: "Date Night",
    title: "Refined Evening & Rooftop",
    occasion: "Dinner Date · Lounge · Art Gallery",
    budget: "Investment & Staples",
    pieces: [
      { type: "Outer", name: "Black Wool-Blend Overcoat", detail: "Sharp silhouette, mid-length" },
      { type: "Knit", name: "Fine-Gauge Black Turtleneck", detail: "Sleek, flattering monochrome base" },
      { type: "Bottom", name: "Pleated Dark Grey Trousers", detail: "Fluid drape, sharp ankle break" },
      { type: "Shoes", name: "Black Leather Chelsea Boots", detail: "Polished finish, timeless shape" },
    ],
    palette: [
      { name: "Jet Black", hex: "#141312" },
      { name: "Slate Grey", hex: "#5C5855" },
      { name: "Gunmetal", hex: "#3A3735" },
    ],
    stylistReason:
      "All-black monochrome creates an instantly sleek, confident silhouette. Textural contrast between the soft knit and structured wool keeps it visually rich.",
  },
  {
    id: "look-03",
    category: "Weekend Easy",
    title: "Relaxed Coffee & Social",
    occasion: "Brunch · Weekend Travel · Casual City Walk",
    budget: "Budget-Friendly ($75–$150)",
    pieces: [
      { type: "Layer", name: "Oversized Denim Overshirt", detail: "Durable cotton, washed indigo" },
      { type: "Inner", name: "Heavyweight Boxy White T-Shirt", detail: "100% breathable organic cotton" },
      { type: "Bottom", name: "Relaxed Straight-Leg Khakis", detail: "Casual drape with relaxed leg" },
      { type: "Shoes", name: "Suede Gum-Sole Loafers", detail: "Effortless slip-on comfort" },
    ],
    palette: [
      { name: "Washed Indigo", hex: "#3D4F5D" },
      { name: "Ecru", hex: "#F2EDE4" },
      { name: "Raw Khaki", hex: "#9E9585" },
    ],
    stylistReason:
      "Layering the denim overshirt over a boxy tee adds depth without feeling overdone. Earth tones make the outfit approachable and easygoing.",
  },
];

export function Hero() {
  const heroRef = useGsapHero();
  const [activeLook, setActiveLook] = useState<LookDemo>(DEMO_LOOKS[0]);
  const [saved, setSaved] = useState(false);

  return (
    <section
      ref={heroRef}
      className="relative min-h-screen pt-32 pb-24 border-b border-[#E5E0D8] bg-[#FAF8F5] overflow-hidden"
    >
      <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
        {/* Value Tag Bar */}
        <div
          data-hero="label"
          className="flex flex-wrap items-center justify-between border-b border-[#E5E0D8] pb-4 mb-12 text-xs font-mono tracking-wider text-[#6B665F] uppercase"
        >
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 bg-[#141312]" />
            <span className="font-bold text-[#141312]">ThreadIQ AI Stylist</span>
            <span>— Personalized Fashion Intelligence</span>
          </div>
          <div className="hidden sm:flex items-center gap-6 text-[11px]">
            <span>✓ Powered by AI</span>
            <span>✓ Tailored to Your Budget</span>
            <span>✓ Remembers Your Style</span>
          </div>
        </div>

        {/* Hero Grid */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12 items-start">
          {/* Left Column: Clear Value Proposition */}
          <div className="lg:col-span-6 flex flex-col justify-between pt-2">
            <div>
              <div className="overflow-hidden">
                <h1 className="font-display text-4xl sm:text-6xl lg:text-[4rem] font-bold leading-[1.1] tracking-tight text-[#141312]">
                  <span data-hero="title-line" className="block">Your Personal</span>
                  <span data-hero="title-line" className="block italic font-serif font-normal">AI Fashion</span>
                  <span data-hero="title-line" className="block">Stylist.</span>
                </h1>
              </div>

              <p
                data-hero="desc"
                className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#524F4A] font-sans"
              >
                Never struggle with what to wear again. ThreadIQ learns your body type, budget, and taste
                to recommend head-to-toe outfits for work, dates, weddings, and every day in between.
              </p>
            </div>

            {/* CTAs & Trust Badges */}
            <div data-hero="actions" className="mt-10 space-y-8">
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="group inline-flex items-center justify-center gap-3 bg-[#141312] px-8 py-4 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-all hover:bg-[#262422]"
                >
                  <span>Start Styling For Free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href="#how-it-works"
                  className="inline-flex items-center justify-center border border-[#141312] px-7 py-4 text-xs font-bold uppercase tracking-widest text-[#141312] transition-colors hover:bg-[#141312] hover:text-[#FAF8F5]"
                >
                  See How It Works
                </Link>
              </div>

              {/* 3 Clear Core Benefits */}
              <div className="grid grid-cols-3 gap-4 border-t border-[#E5E0D8] pt-6 text-left">
                <div>
                  <div className="flex items-center gap-1 text-xs font-bold text-[#141312]">
                    <Sparkles className="size-3.5 text-[#141312]" />
                    <span>Instant Looks</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B665F]">Complete outfits with colors &amp; matching shoes.</p>
                </div>
                <div className="border-l border-[#E5E0D8] pl-4">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#141312]">
                    <DollarSign className="size-3.5 text-[#141312]" />
                    <span>Your Budget</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B665F]">Styles matching your price range and closet.</p>
                </div>
                <div className="border-l border-[#E5E0D8] pl-4">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#141312]">
                    <Clock className="size-3.5 text-[#141312]" />
                    <span>No Guesswork</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B665F]">Explains why pieces work so you dress with ease.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Outfit Demo Card */}
          <div data-hero="specimen" className="lg:col-span-6">
            <div className="border border-[#141312] bg-white p-6 sm:p-8 shadow-sm">
              {/* Demo Header: Choose an Occasion */}
              <div className="flex flex-wrap items-center justify-between border-b border-[#E5E0D8] pb-4 gap-2">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#8C867D] block">
                    Interactive Live Demo
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#141312]">
                    Select An Occasion:
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {DEMO_LOOKS.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => {
                        setActiveLook(l);
                        setSaved(false);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium transition-all ${
                        activeLook.id === l.id
                          ? "bg-[#141312] text-[#FAF8F5]"
                          : "border border-[#E5E0D8] text-[#524F4A] hover:text-[#141312]"
                      }`}
                    >
                      {l.category}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Outfit Preview */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLook.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mt-6 space-y-6"
                >
                  {/* Title & Occasion */}
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#141312]">
                      {activeLook.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#6B665F]">
                      {activeLook.occasion} · <span className="text-[#141312] font-semibold">{activeLook.budget}</span>
                    </p>
                  </div>

                  {/* Curated Pieces Breakdown */}
                  <div className="border-t border-[#E5E0D8] pt-4">
                    <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8C867D] mb-3">
                      Recommended Outfit Pieces:
                    </p>
                    <div className="space-y-2.5">
                      {activeLook.pieces.map((piece, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between border-b border-[#E5E0D8]/60 pb-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-[#8C867D] uppercase w-12">
                              {piece.type}
                            </span>
                            <span className="font-semibold text-[#141312]">{piece.name}</span>
                          </div>
                          <span className="text-[11px] text-[#6B665F] text-right">
                            {piece.detail}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Color Palette */}
                  <div className="border-t border-[#E5E0D8] pt-4">
                    <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8C867D] mb-2">
                      Matching Color Palette:
                    </p>
                    <div className="flex items-center gap-4">
                      {activeLook.palette.map((c) => (
                        <div key={c.name} className="flex items-center gap-2">
                          <span
                            className="size-4 border border-[#141312]/20"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span className="text-xs font-medium text-[#141312]">{c.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stylist Advice */}
                  <div className="bg-[#FAF8F5] p-4 border-l-2 border-[#141312]">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#141312] font-bold mb-1">
                      Why This Outfit Works:
                    </p>
                    <p className="text-xs leading-relaxed text-[#524F4A]">{activeLook.stylistReason}</p>
                  </div>

                  {/* Save Look Button */}
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#6B665F]">
                      Ready to build outfits for your wardrobe?
                    </span>

                    <button
                      onClick={() => setSaved(!saved)}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all ${
                        saved
                          ? "bg-[#141312] text-[#FAF8F5]"
                          : "border border-[#141312] text-[#141312] hover:bg-[#141312] hover:text-[#FAF8F5]"
                      }`}
                    >
                      {saved ? (
                        <>
                          <Check className="size-3.5" />
                          <span>Saved to Your Looks</span>
                        </>
                      ) : (
                        <>
                          <Layers className="size-3.5" />
                          <span>Save Outfit</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
