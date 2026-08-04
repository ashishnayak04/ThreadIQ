"""Canonical internal recommendation model.

``EnrichedRecommendation`` is the single structured shape the engine produces
and the validator expects from the LLM. The response formatter maps it onto the
backend's wire contract; nothing else in the system invents its own shape.
"""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class RecommendationItem(BaseModel):
    name: str = Field(min_length=1)
    category: str = "other"
    description: str = ""
    suggestedColor: str | None = None
    occasion: str | None = None

    @field_validator("name")
    @classmethod
    def _name_not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("item name must not be blank")
        return stripped


class OutfitRecommendation(BaseModel):
    title: str = Field(min_length=1)
    items: list[RecommendationItem] = Field(default_factory=list)
    reason: str = ""
    occasion: str | None = None
    budgetEstimate: str | None = None

    @field_validator("title")
    @classmethod
    def _title_not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("recommendation title must not be blank")
        return stripped


class EnrichedRecommendation(BaseModel):
    type: str = "outfit"
    summary: str = ""
    recommendations: list[OutfitRecommendation] = Field(default_factory=list)
    tips: list[str] = Field(default_factory=list)
    confidence: float = 0.0

    @field_validator("confidence")
    @classmethod
    def _clamp_confidence(cls, value: float) -> float:
        return min(1.0, max(0.0, value))
