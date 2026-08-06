import type { AgeGroup, BudgetRange, Gender } from "@/lib/api/types";

export interface Option<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
}

export const GENDER_OPTIONS: Option<Gender>[] = [
  { value: "FEMALE", label: "Woman", hint: "Feminine-leaning styling" },
  { value: "MALE", label: "Man", hint: "Masculine-leaning styling" },
  { value: "NON_BINARY", label: "Non-binary", hint: "Gender-neutral styling" },
  { value: "PREFER_NOT_TO_SAY", label: "Prefer not to say", hint: "We'll keep it neutral" },
];

export const AGE_GROUP_OPTIONS: Option<AgeGroup>[] = [
  { value: "UNDER_18", label: "Under 18" },
  { value: "AGE_18_24", label: "18 – 24" },
  { value: "AGE_25_34", label: "25 – 34" },
  { value: "AGE_35_44", label: "35 – 44" },
  { value: "AGE_45_54", label: "45 – 54" },
  { value: "AGE_55_PLUS", label: "55+" },
];

export const BUDGET_OPTIONS: Option<BudgetRange>[] = [
  { value: "LOW", label: "Budget-friendly", hint: "High-street & smart buys" },
  { value: "MEDIUM", label: "Mid-range", hint: "Quality staples, occasional splurge" },
  { value: "HIGH", label: "Premium", hint: "Designer-ready" },
  { value: "PREMIUM", label: "Luxury", hint: "Investment pieces" },
];

export const STYLE_SUGGESTIONS = [
  "Minimalist",
  "Classic",
  "Casual",
  "Smart Casual",
  "Formal",
  "Streetwear",
  "Bohemian",
  "Athleisure",
  "Preppy",
  "Edgy",
  "Vintage",
  "Romantic",
  "Cottagecore",
  "Gothic",
] as const;

export const COLOR_SUGGESTIONS = [
  "Black",
  "Cream",
  "Beige",
  "White",
  "Navy",
  "Olive",
  "Sage",
  "Gray",
  "Burgundy",
  "Terracotta",
  "Dusty Rose",
  "Brown",
  "Blue",
  "Green",
  "Mustard",
  "Lavender",
] as const;

export const OCCASION_SUGGESTIONS = [
  "Casual everyday",
  "Work",
  "Interview",
  "Formal event",
  "Date night",
  "Wedding",
  "Party",
  "Brunch",
  "Outdoor",
  "Travel",
  "Gym",
  "Cocktail",
] as const;

export const BODY_TYPE_SUGGESTIONS = [
  "Athletic",
  "Slim",
  "Average",
  "Curvy",
  "Tall",
  "Petite",
  "Broad shoulders",
  "Not sure",
] as const;

export const PRICE_CAP: Record<BudgetRange, string> = {
  LOW: "Under $50 per piece",
  MEDIUM: "$50 – $150 per piece",
  HIGH: "$150 – $400 per piece",
  PREMIUM: "$400+ per piece",
};
