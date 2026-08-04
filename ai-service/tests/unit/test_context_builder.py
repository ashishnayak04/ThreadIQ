from __future__ import annotations

from app.context.builder import ContextBuilder
from app.memory.conversation_memory import ConversationMemory
from app.schemas import RecommendationRequest


def _request(**overrides: object) -> RecommendationRequest:
    payload: dict[str, object] = {
        "message": "What should I wear to a wedding?",
        "context": {
            "sessionId": "s1",
            "sessionTitle": "Wedding",
            "styleProfile": {
                "gender": "female",
                "ageGroup": "adult",
                "preferredStyles": ["minimal", "elegant"],
                "favoriteColors": ["navy", "beige"],
                "budget": "$150-300",
                "occasionPreferences": ["wedding", "work"],
                "bodyType": "petite",
            },
            "recentMessages": [
                {"role": "user", "content": "I have a wedding next month"},
            ],
            "recentRecommendations": ["Previous look A"],
        },
    }
    payload.update(overrides)
    return RecommendationRequest.model_validate(payload)


def _builder() -> ContextBuilder:
    return ContextBuilder(ConversationMemory(max_messages=5, max_chars=1000))


def test_maps_profile_and_history() -> None:
    context = _builder().build(_request())
    assert context.profile.gender == "female"
    assert context.profile.budget == "$150-300"
    assert context.userMessage == "What should I wear to a wedding?"
    assert context.recentRecommendations == ["Previous look A"]
    assert len(context.conversationTurns) == 1
    assert context.facts == []


def test_absent_profile_adds_fact() -> None:
    context = _builder().build(
        _request(
            context={
                "sessionId": "s1",
                "sessionTitle": "",
                "styleProfile": None,
                "recentMessages": [],
                "recentRecommendations": [],
            }
        )
    )
    assert context.profile.is_empty is True
    assert any("no style profile" in fact for fact in context.facts)


def test_recommendation_history_is_bounded() -> None:
    context = _builder().build(
        _request(
            context={
                "sessionId": "s1",
                "sessionTitle": "",
                "styleProfile": None,
                "recentMessages": [],
                "recentRecommendations": ["A", "B", "C", "D", "E"],
            }
        )
    )
    assert context.recentRecommendations == ["C", "D", "E"]


def test_empty_profile_text_is_friendly() -> None:
    context = _builder().build(
        _request(
            context={
                "sessionId": "s1",
                "sessionTitle": "",
                "styleProfile": None,
                "recentMessages": [],
                "recentRecommendations": [],
            }
        )
    )
    assert "not specified" in context.profile.as_text()
