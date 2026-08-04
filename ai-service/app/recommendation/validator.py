"""The Recommendation Validator parses raw LLM output into structured models.

It is a pure function of its input - no provider calls, no side effects. The
engine uses the returned ``ValidationOutcome`` to decide whether a single
repair pass is warranted.
"""

from __future__ import annotations

from dataclasses import dataclass

from pydantic import ValidationError

from app.models.enrichment import EnrichedRecommendation
from app.utils.json import extract_json_object, safe_json_loads


@dataclass(frozen=True)
class ValidationOutcome:
    recommendation: EnrichedRecommendation | None = None
    errors: tuple[str, ...] = ()


class RecommendationValidator:
    """Parses and quality-checks an ``EnrichedRecommendation`` from text."""

    def parse(self, raw_content: str) -> ValidationOutcome:
        if not raw_content.strip():
            return ValidationOutcome(errors=("LLM returned an empty response",))

        extracted = extract_json_object(raw_content)
        if extracted is None:
            return ValidationOutcome(errors=("no JSON object found in LLM output",))

        try:
            data = safe_json_loads(extracted)
        except ValueError as exc:
            return ValidationOutcome(errors=(f"invalid JSON: {exc}",))

        if not isinstance(data, dict):
            return ValidationOutcome(errors=("JSON root must be an object",))

        try:
            recommendation = EnrichedRecommendation.model_validate(data)
        except ValidationError as exc:
            return ValidationOutcome(errors=self._format_errors(exc))

        quality_errors = self._quality_check(recommendation)
        if quality_errors:
            return ValidationOutcome(errors=quality_errors)
        return ValidationOutcome(recommendation=recommendation)

    @staticmethod
    def _quality_check(recommendation: EnrichedRecommendation) -> tuple[str, ...]:
        errors: list[str] = []
        if recommendation.type == "outfit":
            if not recommendation.recommendations:
                errors.append("type 'outfit' requires at least one recommendation")
            elif not recommendation.recommendations[0].items:
                errors.append("primary outfit recommendation has no items")
        if not recommendation.summary.strip():
            errors.append("summary must not be empty")
        return tuple(errors)

    @staticmethod
    def _format_errors(exc: ValidationError) -> tuple[str, ...]:
        formatted: list[str] = []
        for error in exc.errors():
            location = ".".join(str(part) for part in error["loc"])
            formatted.append(f"{location}: {error['msg']}")
        return tuple(formatted)
