"""The Response Formatter maps the internal recommendation onto the wire contract.

The primary look becomes ``structured``; the full set - secondary looks, styling
tips, confidence, and observability metadata - is preserved in ``meta`` so
richer clients can render more than the minimal contract.
"""

from __future__ import annotations

from typing import Any

from app.models.enrichment import RecommendationItem
from app.recommendation.engine import GenerationResult
from app.schemas.responses import (
    ApiSuccess,
    OutfitItemOut,
    RecommendationDataOut,
    StructuredRecommendationOut,
)


class ResponseFormatter:
    """Builds the ``ApiSuccess`` envelope from a ``GenerationResult``."""

    def format(self, result: GenerationResult, *, latency_ms: int) -> ApiSuccess:
        recommendation = result.recommendation
        primary = recommendation.recommendations[0] if recommendation.recommendations else None

        structured = (
            StructuredRecommendationOut(
                type=recommendation.type,
                title=primary.title,
                summary=recommendation.summary or None,
                occasion=primary.occasion,
                budgetEstimate=primary.budgetEstimate,
                outfitItems=[self._item(item) for item in primary.items],
            )
            if primary is not None
            else None
        )

        meta: dict[str, Any] = {
            "provider": result.provider,
            "model": result.model,
            "promptVersion": result.promptVersion,
            "latencyMs": latency_ms,
            "retryCount": result.retryCount,
            "confidence": recommendation.confidence,
            "type": recommendation.type,
        }
        if recommendation.tips:
            meta["tips"] = list(recommendation.tips)
        if len(recommendation.recommendations) > 1:
            meta["alternates"] = [
                {
                    "title": alternate.title,
                    "occasion": alternate.occasion,
                    "budgetEstimate": alternate.budgetEstimate,
                    "reason": alternate.reason,
                    "items": [self._item_dict(item) for item in alternate.items],
                }
                for alternate in recommendation.recommendations[1:]
            ]

        content = recommendation.summary or (primary.reason if primary is not None else "")
        return ApiSuccess(
            data=RecommendationDataOut(
                content=content,
                structured=structured,
                meta=meta,
            )
        )

    @staticmethod
    def _item(item: RecommendationItem) -> OutfitItemOut:
        return OutfitItemOut(
            name=item.name,
            category=item.category,
            description=item.description,
            suggestedColor=item.suggestedColor,
            occasion=item.occasion,
        )

    @staticmethod
    def _item_dict(item: RecommendationItem) -> dict[str, Any]:
        return {
            "name": item.name,
            "category": item.category,
            "description": item.description,
            "suggestedColor": item.suggestedColor,
            "occasion": item.occasion,
        }
