import { FileHeart, MessagesSquare, Shirt } from "lucide-react";

import { Section } from "@/components/landing/section";

const STEPS = [
  {
    step: "01",
    icon: FileHeart,
    title: "Build your style profile",
    description:
      "Answer a few gentle questions about your gender, age, favorite colors, budget, and the occasions you live in.",
  },
  {
    step: "02",
    icon: MessagesSquare,
    title: "Ask your stylist anything",
    description:
      "Tell ThreadIQ where you're going — a job interview, a date, a lazy Sunday — and it responds like a real stylist.",
  },
  {
    step: "03",
    icon: Shirt,
    title: "Get a complete look",
    description:
      "Receive a structured outfit with every piece, suggested colors, and the reasoning behind each choice.",
  },
];

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      eyebrow="How it works"
      title="From 'I have nothing to wear' to a full look in minutes"
      description="Three steps. No fashion degree required."
    >
      <div className="relative grid gap-10 sm:grid-cols-3 sm:gap-8">
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 top-9 hidden h-px bg-gradient-to-r from-transparent via-sand-300 to-transparent sm:block"
        />
        {STEPS.map((item) => (
          <div key={item.step} className="relative text-center">
            <div className="relative z-10 mx-auto flex size-[4.5rem] items-center justify-center rounded-2xl border border-border bg-card shadow-card">
              <item.icon className="size-6 text-sage-700" strokeWidth={1.6} />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
              Step {item.step}
            </p>
            <h3 className="mt-2 font-display text-xl font-semibold">{item.title}</h3>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}
