"""Deterministic fake provider for tests.

Mirrors the ``BaseProvider`` contract so the real service/engine pipeline can
run end-to-end in tests without any LLM, API key, or network access.
"""

from __future__ import annotations

import json
from typing import Any

from app.providers.base import BaseProvider, ProviderConfig, ProviderResponse


def sample_recommendation_payload() -> dict[str, Any]:
    return {
        "type": "outfit",
        "summary": "Here is a polished brunch look built around a cream blazer.",
        "recommendations": [
            {
                "title": "Cream blazer weekend look",
                "items": [
                    {
                        "name": "cream linen blazer",
                        "category": "outerwear",
                        "description": "Unstructured, breathable linen",
                        "suggestedColor": "cream",
                        "occasion": "brunch",
                    },
                    {
                        "name": "navy slim chinos",
                        "category": "bottom",
                        "description": "Tailored slim fit",
                        "suggestedColor": "navy",
                        "occasion": "brunch",
                    },
                    {
                        "name": "white leather sneakers",
                        "category": "footwear",
                        "description": "Minimal clean leather",
                        "suggestedColor": "white",
                        "occasion": "brunch",
                    },
                ],
                "reason": "Pairs well with a neutral palette and a smart-casual dress code.",
                "occasion": "brunch",
                "budgetEstimate": "$120-180",
            }
        ],
        "tips": ["Roll the blazer sleeves once", "Add a gold watch for polish"],
        "confidence": 0.9,
    }


class FakeProvider(BaseProvider):
    name = "fake"

    def __init__(
        self,
        *,
        responses: list[str] | None = None,
        errors: list[BaseException] | None = None,
    ) -> None:
        super().__init__(ProviderConfig(model="fake-model", temperature=0.0, max_tokens=512))
        self._responses = list(responses or [json.dumps(sample_recommendation_payload())])
        self._errors = list(errors or [])
        self.calls: list[dict[str, Any]] = []

    async def complete(
        self,
        *,
        system: str,
        user: str,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> ProviderResponse:
        self.calls.append(
            {
                "system": system,
                "user": user,
                "temperature": temperature,
                "max_tokens": max_tokens,
            }
        )
        if self._errors:
            error = self._errors.pop(0)
            raise error
        content = self._responses.pop(0)
        return ProviderResponse(content=content, model=self.model)
