"use client";

import { motion } from "framer-motion";

export const WELCOME_PROMPTS = [
  {
    icon: "🌅",
    label: "Work",
    prompt: "What should I wear for a relaxed-casual day at the office?",
  },
  {
    icon: "💼",
    label: "Interview",
    prompt: "Help me put together a confident outfit for a job interview.",
  },
  {
    icon: "🌿",
    label: "Weekend",
    prompt: "Build me a summer weekend outfit I can mix and match.",
  },
  {
    icon: "✨",
    label: "Date night",
    prompt: "Suggest a stylish but comfortable outfit for a dinner date.",
  },
] as const;

export function SuggestedPrompts({
  onSelect,
  compact,
}: {
  onSelect: (prompt: string) => void;
  compact?: boolean;
}) {
  const list = compact ? WELCOME_PROMPTS.slice(0, 4) : WELCOME_PROMPTS;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {list.map((item, i) => (
        <motion.button
          key={item.label}
          type="button"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 * i, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          onClick={() => onSelect(item.prompt)}
          className="group flex flex-col items-start gap-1.5 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-sage-300 hover:shadow-lift"
        >
          <span className="text-lg">{item.icon}</span>
          <span className="text-sm font-semibold">{item.label}</span>
          <span className="text-xs leading-relaxed text-muted-foreground">{item.prompt}</span>
        </motion.button>
      ))}
    </div>
  );
}
