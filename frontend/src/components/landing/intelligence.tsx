import { BrainCircuit, CheckCircle2, Clock3 } from "lucide-react";

import { Section } from "@/components/landing/section";

const PILLARS = [
  {
    title: "Remembers you",
    description: "Your style profile and full chat history shape every reply.",
  },
  {
    title: "Reasons about occasions",
    description: "A beach day and a boardroom need very different looks.",
  },
  {
    title: "Respects your budget",
    description: "Luxury taste on a student budget? It finds the middle ground.",
  },
  {
    title: "Explains its choices",
    description: "Every recommendation comes with the 'why' behind it.",
  },
];

export function Intelligence() {
  return (
    <Section
      id="intelligence"
      eyebrow="AI fashion intelligence"
      title="Not a chatbot. A stylist with a memory."
      description="Generic AI answers fashion questions. ThreadIQ learns who you are — then styles accordingly."
    >
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-5">
          {PILLARS.map((pillar) => (
            <div key={pillar.title} className="flex items-start gap-4">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sage-600" strokeWidth={1.75} />
              <div>
                <h3 className="font-display text-lg font-semibold">{pillar.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-lift">
            <div className="flex items-center gap-2 border-b border-border/70 pb-4">
              <div className="flex size-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
                <BrainCircuit className="size-4.5" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-sm font-semibold leading-none">How ThreadIQ thinks</p>
                <p className="mt-1 text-xs text-muted-foreground">Context your stylist sees</p>
              </div>
            </div>

            <div className="space-y-4 pt-4">
              <div className="rounded-xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">
                  Your profile
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {["Female · 25–34", "Smart casual", "Sage · Cream · Navy", "Mid-range", "Work + weekend"].map(
                    (chip) => (
                      <span
                        key={chip}
                        className="rounded-full bg-sage-50 px-2.5 py-1 text-xs font-medium text-sage-700"
                      >
                        {chip}
                      </span>
                    ),
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">
                  Conversation memory
                </p>
                <div className="mt-2.5 space-y-2">
                  <p className="rounded-lg bg-card px-3 py-2 text-xs leading-relaxed text-foreground shadow-card">
                    "I loved the blazer you suggested for my interview."
                  </p>
                  <p className="rounded-lg bg-card px-3 py-2 text-xs leading-relaxed text-foreground shadow-card">
                    "Great — we'll build more looks around that fit."
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-sage-50 px-4 py-3">
                <Clock3 className="size-4 shrink-0 text-sage-600" />
                <p className="text-xs leading-relaxed text-sage-800">
                  Combined with occasion, budget, and trend awareness → a personalized look.
                </p>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="absolute -right-5 -top-5 -z-10 size-40 rounded-full bg-sage-100/70 blur-2xl"
          />
        </div>
      </div>
    </Section>
  );
}
