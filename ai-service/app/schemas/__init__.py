"""Request and response schemas.

These define the wire contract with the Node.js backend:

- ``RecommendationRequest`` mirrors ``backend/src/ai/types.ts#AiGenerateRequest``.
- ``ApiSuccess`` mirrors the backend's expected success envelope
  ``{ success, data: { content, structured, meta } }``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

REQUEST_FIELD_MAX_LENGTH = 20000


class StyleProfileIn(BaseModel):
    gender: str = ""
    ageGroup: str = ""
    preferredStyles: list[str] = Field(default_factory=list)
    favoriteColors: list[str] = Field(default_factory=list)
    budget: str = ""
    occasionPreferences: list[str] = Field(default_factory=list)
    bodyType: str | None = None


class ContextMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=REQUEST_FIELD_MAX_LENGTH)


class ContextIn(BaseModel):
    sessionId: str = Field(min_length=1, max_length=128)
    sessionTitle: str = Field(default="", max_length=200)
    styleProfile: StyleProfileIn | None = None
    recentMessages: list[ContextMessageIn] = Field(default_factory=list)
    recentRecommendations: list[str] = Field(default_factory=list, max_length=50)

    @field_validator("recentRecommendations")
    @classmethod
    def _strip_titles(cls, values: list[str]) -> list[str]:
        return [value.strip() for value in values if value.strip()]


class GenerateOptionsIn(BaseModel):
    temperature: float | None = Field(default=None, ge=0.0, le=2.0)
    maxTokens: int | None = Field(default=None, ge=1, le=32000)


class RecommendationRequest(BaseModel):
    message: str = Field(min_length=1, max_length=REQUEST_FIELD_MAX_LENGTH)
    context: ContextIn
    options: GenerateOptionsIn | None = None

    @field_validator("message")
    @classmethod
    def _message_not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("message must not be blank")
        return stripped
