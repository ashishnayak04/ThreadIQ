import { Quote } from "lucide-react";

import { Section } from "@/components/landing/section";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const TESTIMONIALS = [
  {
    quote:
      "I used to stare at my closet for twenty minutes every morning. Now I ask ThreadIQ and I'm out the door in five.",
    name: "Maya R.",
    role: "Software engineer",
    initials: "MR",
  },
  {
    quote:
      "As someone who genuinely doesn't 'get' fashion, the explanations are the magic. It doesn't just tell me what to wear — it teaches me.",
    name: "Daniel O.",
    role: "Graduate student",
    initials: "DO",
  },
  {
    quote:
      "The budget-aware recommendations are unreal. I walked into a wedding looking sharp on half what I'd planned to spend.",
    name: "Sofia L.",
    role: "Marketing manager",
    initials: "SL",
  },
];

export function Testimonials() {
  return (
    <Section
      id="testimonials"
      eyebrow="Loved by"
      title="People who stopped second-guessing"
      description="Early voices from students, professionals, and the style-curious."
    >
      <div className="grid gap-5 md:grid-cols-3">
        {TESTIMONIALS.map((item) => (
          <figure
            key={item.name}
            className="flex flex-col rounded-2xl border border-border bg-card p-7 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
          >
            <Quote className="size-6 text-sage-300" aria-hidden="true" />
            <blockquote className="mt-4 flex-1 font-display text-[1.05rem] font-medium leading-relaxed text-foreground">
              "{item.quote}"
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 border-t border-border/70 pt-5">
              <Avatar className="size-9">
                <AvatarFallback>{item.initials}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold">{item.name}</p>
                <p className="text-xs text-muted-foreground">{item.role}</p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}
