import { apiRequest } from "./client";
import type { OutfitColor } from "../style/outfit-color";

export type StylePlanInput = {
  occasion: "everyday" | "office" | "evening" | "formal" | "outdoor";
  weather: "hot" | "mild" | "cold" | "rain";
  outside: boolean;
  style?: "minimal" | "classic" | "relaxed" | "expressive";
  fit?: "relaxed" | "regular" | "tailored";
  color?: OutfitColor;
  budget: "reuse" | "value" | "flexible";
  silhouette: "either" | "separates" | "dress";
};

export type StylePlan = {
  id: string;
  title: string;
  pieces: { role: string; name: string; closet_id: string | null }[];
  palette: string[];
  reasons: string[];
};

export function getStylePlans(input: StylePlanInput) {
  return apiRequest<{ plans: StylePlan[] }>("/studio/style-plans", {
    method: "POST",
    body: input,
  });
}
