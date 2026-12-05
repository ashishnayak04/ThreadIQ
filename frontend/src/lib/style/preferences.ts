import { z } from "zod";
import type { StylePlanInput } from "../api/style-plans";

const preferences = z.object({
  style: z.enum(["minimal", "classic", "relaxed", "expressive"]).optional(),
  fit: z.enum(["relaxed", "regular", "tailored"]).optional(),
  color: z
    .enum([
      "black",
      "white",
      "gray",
      "navy",
      "blue",
      "earth",
      "green",
      "red",
      "warm",
      "purple",
    ])
    .optional(),
  budget: z.enum(["reuse", "value", "flexible"]),
  silhouette: z.enum(["either", "separates", "dress"]),
});

function key(userId: string) {
  return `threadiq.stylist.v1.${userId}`;
}

export function readPreferences(userId: string | undefined) {
  if (!userId || typeof window === "undefined") return {};
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(key(userId)) ?? "null",
    );
    const parsed = preferences.safeParse(stored);
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function savePreferences(userId: string, input: StylePlanInput) {
  window.localStorage.setItem(
    key(userId),
    JSON.stringify(preferences.parse(input)),
  );
}
