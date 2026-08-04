from __future__ import annotations

import json

from app.recommendation.validator import RecommendationValidator

from tests.fakes.fake_provider import sample_recommendation_payload


def _payload(**overrides: object) -> str:
    data = sample_recommendation_payload()
    data.update(overrides)
    return json.dumps(data)


def test_parses_valid_output() -> None:
    outcome = RecommendationValidator().parse(_payload())
    assert outcome.recommendation is not None
    assert outcome.errors == ()
    assert outcome.recommendation.type == "outfit"


def test_empty_output() -> None:
    outcome = RecommendationValidator().parse("   ")
    assert outcome.recommendation is None
    assert "empty" in outcome.errors[0]


def test_non_json_output() -> None:
    outcome = RecommendationValidator().parse("sorry, I cannot help with that")
    assert outcome.recommendation is None
    assert "no JSON object" in outcome.errors[0]


def test_invalid_json() -> None:
    outcome = RecommendationValidator().parse('{"type": "outfit",')
    assert outcome.recommendation is None
    assert "invalid JSON" in outcome.errors[0]


def test_missing_required_fields() -> None:
    outcome = RecommendationValidator().parse(json.dumps({"type": "outfit"}))
    assert outcome.recommendation is None
    assert outcome.errors


def test_fenced_json_extracted() -> None:
    payload = _payload()
    outcome = RecommendationValidator().parse(f"```json\n{payload}\n```")
    assert outcome.recommendation is not None


def test_confidence_clamped_high() -> None:
    outcome = RecommendationValidator().parse(_payload(confidence=5.0))
    assert outcome.recommendation is not None
    assert outcome.recommendation.confidence == 1.0


def test_confidence_clamped_low() -> None:
    outcome = RecommendationValidator().parse(_payload(confidence=-2.0))
    assert outcome.recommendation is not None
    assert outcome.recommendation.confidence == 0.0


def test_outfit_requires_items() -> None:
    data = sample_recommendation_payload()
    data["recommendations"][0]["items"] = []
    outcome = RecommendationValidator().parse(json.dumps(data))
    assert outcome.recommendation is None
    assert any("no items" in error for error in outcome.errors)


def test_outfit_requires_at_least_one_look() -> None:
    data = sample_recommendation_payload()
    data["recommendations"] = []
    outcome = RecommendationValidator().parse(json.dumps(data))
    assert outcome.recommendation is None
    assert any("at least one recommendation" in error for error in outcome.errors)
