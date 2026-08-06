import { GraduationCap, Briefcase, HeartHandshake, ShoppingBag } from "lucide-react";

import { Section } from "@/components/landing/section";

const BENEFITS = [
  {
    icon: GraduationCap,
    title: "For students",
    description: "Look pulled-together on a campus budget — no more guessing what 'smart casual' means.",
  },
  {
    icon: Briefcase,
    title: "For professionals",
    description: "Walk into interviews and boardrooms dressed for the room, without the morning anxiety.",
  },
  {
    icon: HeartHandshake,
    title: "For the style-curious",
    description: "Wanted to experiment with your look but didn't know where to start? Start here.",
  },
  {
    icon: ShoppingBag,
    title: "For the overwhelmed",
    description: "End decision fatigue. One conversation, one clear outfit, done.",
  },
];

export function Benefits() {
  return (
    <Section
      eyebrow="Who it's for"
      title="Built for everyone who gets dressed in the morning"
      description="Whether you're a fashion obsessive or fashion-avoidant, ThreadIQ meets you where you are."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFITS.map((benefit) => (
          <div
            key={benefit.title}
            className="group rounded-2xl border border-border bg-sand-50/60 p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-sage-200 hover:bg-sage-50"
          >
            <div className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-card text-sage-700 shadow-card">
              <benefit.icon className="size-5" strokeWidth={1.75} />
            </div>
            <h3 className="font-display text-base font-semibold">{benefit.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {benefit.description}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}
