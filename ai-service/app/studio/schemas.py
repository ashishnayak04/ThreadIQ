"""Schemas for camera body scanning and occasion outfit suggestions."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

BodyBuild = Literal["slim", "athletic", "regular", "broad"]
ClothingSize = Literal["XS", "S", "M", "L", "XL"]
ShoulderLabel = Literal["narrow", "balanced", "broad"]
HeightProfile = Literal["petite", "average", "tall"]
SkinTone = Literal["fair", "light-medium", "medium", "tan", "deep"]
HairColor = Literal["black", "dark-brown", "brown", "blonde", "auburn", "gray"]
HairStyle = Literal["short", "medium", "long"]
FramingType = Literal["full-body", "upper-body", "portrait"]


class BodySpecs(BaseModel):
    body_build: BodyBuild = "regular"
    estimated_size: ClothingSize = "M"
    shoulder_ratio: float = Field(default=1.12, ge=0.5, le=2.5)
    shoulder_width_label: ShoulderLabel = "balanced"
    height_profile: HeightProfile = "average"
    skin_tone: SkinTone = "medium"
    hair_color: HairColor = "dark-brown"
    hair_style: HairStyle = "short"
    confidence: float = Field(default=0.75, ge=0.0, le=1.0)
    framing: FramingType = "upper-body"
    notes: list[str] = Field(default_factory=list)


class BodyScanRequest(BaseModel):
    image_base64: str = Field(min_length=32, description="Base64 or data-URI encoded camera frame")


class BodyScanResponse(BaseModel):
    specs: BodySpecs
    analyzer: str = "opencv+vision"


class OutfitSuggestRequest(BaseModel):
    specs: BodySpecs
    occasion: str = Field(min_length=2, max_length=120)
    weather: str | None = Field(default=None, max_length=60)
    style_preference: str | None = Field(default=None, max_length=120)


class OutfitSuggestion(BaseModel):
    id: str
    title: str
    category: Literal["upper_body", "lower_body", "dresses"] = "upper_body"
    garment_image_url: str
    color_palette: list[str]
    fit_reason: str
    occasion_match: str
    estimated_price_tier: str


class OutfitSuggestResponse(BaseModel):
    outfits: list[OutfitSuggestion]
    occasion: str


class StudioApiSuccess(BaseModel):
    success: bool = True
    data: dict
