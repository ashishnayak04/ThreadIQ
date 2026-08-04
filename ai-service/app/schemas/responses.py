"""Response envelope shared by all endpoints.

The success envelope matches the contract the Node backend validates in
``backend/src/ai/client.ts`` (``aiResponseEnvelopeSchema``): a single
``content`` string for chat display, an optional ``structured`` primary
recommendation, and a ``meta`` bag of JSON-safe observability values.
"""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class OutfitItemOut(BaseModel):
    name: str
    category: str
    description: str
    suggestedColor: str | None = None
    occasion: str | None = None


class StructuredRecommendationOut(BaseModel):
    type: str
    title: str
    summary: str | None = None
    occasion: str | None = None
    budgetEstimate: str | None = None
    outfitItems: list[OutfitItemOut] = Field(default_factory=list)


class RecommendationDataOut(BaseModel):
    content: str
    structured: StructuredRecommendationOut | None = None
    meta: dict[str, Any] = Field(default_factory=dict)


class ApiSuccess(BaseModel):
    success: Literal[True] = True
    data: RecommendationDataOut


class ApiErrorDetail(BaseModel):
    code: str
    message: str
    requestId: str


class ApiErrorBody(BaseModel):
    success: Literal[False] = False
    error: ApiErrorDetail
