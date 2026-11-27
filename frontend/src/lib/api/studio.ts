import { apiRequest } from "@/lib/api/client";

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

export interface SuggestOutfitsResponse {
  occasion: string;
  outfits: OutfitSuggestion[];
}

export const studioApi = {
  bodyScan: (imageBase64: string) =>
    apiRequest<BodyScanResponse>("/studio/body-scan", {
      method: "POST",
      body: JSON.stringify({ imageBase64 }),
    }),

  suggestOutfits: (input: {
    specs: BodySpecs;
    occasion: string;
    weather?: string;
    stylePreference?: string;
  }) =>
    apiRequest<SuggestOutfitsResponse>("/studio/suggest-outfits", {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
