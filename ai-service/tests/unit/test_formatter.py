from __future__ import annotations

from app.models.enrichment import EnrichedRecommendation
from app.recommendation.engine import GenerationResult
from app.recommendation.formatter import ResponseFormatter

from tests.fakes.fake_provider import sample_recommendation_payload


def _result() -> GenerationResult:
    recommendation = EnrichedRecommendation.model_validate(sample_recommendation_payload())
    return GenerationResult(
        recommendation=recommendation,
        provider="fake",
        model="fake-model",
        retryCount=2,
        promptVersion="1.0.0",
    )


def test_maps_primary_to_structured() -> None:
    response = ResponseFormatter().format(_result(), latency_ms=42)
    assert response.success is True
    structured = response.data.structured
    assert structured is not None
    assert structured.title == "Cream blazer weekend look"
    assert structured.type == "outfit"
    assert structured.budgetEstimate == "$120-180"
    assert len(structured.outfitItems) == 3
    assert structured.outfitItems[0].suggestedColor == "cream"


def test_meta_carries_observability_and_content() -> None:
    response = ResponseFormatter().format(_result(), latency_ms=42)
    meta = response.data.meta
    assert meta["provider"] == "fake"
    assert meta["model"] == "fake-model"
    assert meta["promptVersion"] == "1.0.0"
    assert meta["retryCount"] == 2
    assert meta["latencyMs"] == 42
    assert meta["confidence"] == 0.9
    assert "tips" in meta
    assert response.data.content.startswith("Here is a polished brunch look")


def test_null_structured_when_no_look() -> None:
    result = GenerationResult(
        recommendation=EnrichedRecommendation(
            type="advice",
            summary="Just a tip.",
            recommendations=[],
            tips=[],
            confidence=0.5,
        ),
        provider="fake",
        model="m",
        retryCount=0,
        promptVersion="1.0.0",
    )
    response = ResponseFormatter().format(result, latency_ms=5)
    assert response.data.structured is None
    assert response.data.content == "Just a tip."


def test_alternates_exposed_in_meta() -> None:
    recommendation = EnrichedRecommendation.model_validate(sample_recommendation_payload())
    recommendation.recommendations.append(recommendation.recommendations[0])
    result = GenerationResult(
        recommendation=recommendation,
        provider="fake",
        model="m",
        retryCount=0,
        promptVersion="1.0.0",
    )
    response = ResponseFormatter().format(result, latency_ms=5)
    assert len(response.data.meta["alternates"]) == 1
