import {
  Bot,
  Heart,
  Palette,
  PenLine,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Section } from "@/components/landing/section";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Bot,
    title: "A stylist that talks back",
    description:
      "Chat naturally — 'what should I wear to a wedding?' — and get thoughtful, occasion-aware answers in seconds.",
  },
  {
    icon: Palette,
    title: "A profile that learns you",
    description:
      "Gender, age, favorite colors, budget, occasions. The more you share, the sharper every recommendation gets.",
  },
  {
    icon: Wallet,
    title: "Styled to your budget",
    description:
      "From high-street finds to investment pieces, every look lands inside the price range you're comfortable with.",
  },
  {
    icon: Sparkles,
    title: "Outfits, not one-liners",
    description:
      "Structured recommendations with complete looks — pieces, colors, and why they work together.",
  },
  {
    icon: Heart,
    title: "Save what you love",
    description:
      "Build a personal lookbook of favorites and revisit them whenever you need a style decision fast.",
  },
  {
    icon: PenLine,
    title: "Memory that compounds",
    description:
      "ThreadIQ remembers your history, so each conversation builds on the last — your taste evolves, and so do we.",
  },
];

export function Features() {
  return (
    <Section
      id="features"
      eyebrow="Why ThreadIQ"
      title="Fashion intelligence, minus the guesswork"
      description="ThreadIQ pairs conversational AI with a persistent understanding of you — so dressing well becomes effortless."
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <Card
            key={feature.title}
            className="group p-6 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-7"
          >
            <div className="mb-5 inline-flex size-11 items-center justify-center rounded-xl bg-sage-100 text-sage-700 transition-colors group-hover:bg-sage-600 group-hover:text-sage-50">
              <feature.icon className="size-5" strokeWidth={1.75} />
            </div>
            <h3 className="font-display text-lg font-semibold">{feature.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {feature.description}
            </p>
          </Card>
        ))}
      </div>
    </Section>
  );
}
