import { apiRequest } from "@/lib/api/client";
import type { PoseLandmarksSummary } from "@/lib/hooks/use-pose-tracker";

export type BodyBuild = "slim" | "athletic" | "regular" | "broad";
export type ClothingSize = "XS" | "S" | "M" | "L" | "XL";
export type ShoulderLabel = "narrow" | "balanced" | "broad";
export type HeightProfile = "petite" | "average" | "tall";
export type SkinTone = "fair" | "light-medium" | "medium" | "tan" | "deep";
export type HairColor = "black" | "dark-brown" | "brown" | "blonde" | "auburn" | "gray";
export type HairStyle = "short" | "medium" | "long";

export interface BodySpecs {
  body_build: BodyBuild;
  estimated_size: ClothingSize;
  shoulder_ratio: number;
  shoulder_width_label: ShoulderLabel;
  height_profile: HeightProfile;
  height_cm?: number | null;
  estimated_shoulder_cm?: number | null;
  estimated_chest_cm?: number | null;
  skin_tone: SkinTone;
  hair_color: HairColor;
  hair_style: HairStyle;
  confidence: number;
  framing: "full-body" | "upper-body" | "portrait";
  notes: string[];
}

export interface BodyScanResponse {
  specs: BodySpecs;
  analyzer: string;
}

export interface OutfitSuggestion {
  id: string;
  title: string;
  category: "upper_body" | "lower_body" | "dresses";
  garment_image_url: string;
  color_palette: string[];
  fit_reason: string;
  occasion_match: string;
  estimated_price_tier: string;
}

export interface StylingAdvice {
  headline: string;
  color_harmony: string;
  footwear_pairing: string;
  accessory_pairing: string;
  source: "llm" | "rule-engine";
}

export interface BrandSizePrediction {
  brand: string;
  size: ClothingSize;
  note: string;
}

export interface SuggestOutfitsResponse {
  occasion: string;
  outfits: OutfitSuggestion[];
  styling_advice?: StylingAdvice;
  brand_sizes?: BrandSizePrediction[];
}

export interface SavedSpecsResponse {
  specs: BodySpecs | null;
  heightCm: number | null;
  lastOccasion: string | null;
}

export interface ClosetItem {
  id: string;
  title: string;
  category: "upper_body" | "lower_body" | "dresses";
  imageUrl: string;
  createdAt: string;
}

export interface WeeklyPlanDay {
  day: string;
  occasion: string;
  weather: string;
  outfit: OutfitSuggestion;
}

export interface SharedLookData {
  id: string;
  title: string;
  occasion: string | null;
  afterUrl: string;
  beforeUrl: string | null;
  votes: { wear: number; skip: number };
}

export const studioApi = {
  getFeatures: () =>
    apiRequest<{ photoTryOn: boolean; garmentUrlImport: boolean }>(
      "/features",
      { auth: false },
    ),

  bodyScan: (input: {
    imageBase64: string;
    heightCm?: number;
    poseLandmarks?: PoseLandmarksSummary;
  }) =>
    apiRequest<BodyScanResponse>("/studio/body-scan", {
      method: "POST",
      body: input,
    }),

  suggestOutfits: (input: {
    specs: BodySpecs;
    occasion: string;
    weather?: string;
    stylePreference?: string;
  }) =>
    apiRequest<SuggestOutfitsResponse>("/studio/suggest-outfits", {
      method: "POST",
      body: input,
    }),

  garmentCutout: (imageUrl: string) =>
    apiRequest<{ cutoutDataUri: string }>("/studio/garment-cutout", {
      method: "POST",
      body: { imageUrl },
    }),

  getSpecs: () => apiRequest<SavedSpecsResponse>("/studio/specs"),

  saveSpecs: (specs: BodySpecs, occasion?: string) =>
    apiRequest<{ specs: BodySpecs }>("/studio/specs", {
      method: "PUT",
      body: { specs, occasion },
    }),

  listCloset: () => apiRequest<{ items: ClosetItem[] }>("/studio/closet"),

  addToCloset: (input: {
    title: string;
    category: "upper_body" | "lower_body" | "dresses";
    imageUrl: string;
  }) =>
    apiRequest<{ item: ClosetItem }>("/studio/closet", {
      method: "POST",
      body: input,
    }),

  removeFromCloset: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/studio/closet/${id}`, { method: "DELETE" }),

  extractGarment: (url: string) =>
    apiRequest<{ title: string; imageUrl: string }>("/studio/extract-garment", {
      method: "POST",
      body: { url },
    }),

  weeklyPlan: (input: { specs: BodySpecs; latitude?: number; longitude?: number }) =>
    apiRequest<{ days: WeeklyPlanDay[] }>("/studio/weekly-plan", {
      method: "POST",
      body: input,
    }),

  createShare: (input: {
    title: string;
    afterUrl: string;
    beforeUrl?: string;
    occasion?: string;
  }) =>
    apiRequest<{ shareId: string }>("/studio/share", {
      method: "POST",
      body: input,
    }),
};
