from __future__ import annotations

from app.exceptions.errors import ProviderUnavailableError

from tests.fakes.fake_provider import FakeProvider

AUTH = {"Authorization": "Bearer test-shared-key"}
GENERATE_URL = "/api/v1/ai/recommendations/generate"


def _payload() -> dict[str, object]:
    return {
        "message": "What should I wear to brunch?",
        "context": {
            "sessionId": "session-1",
            "sessionTitle": "Brunch plans",
            "styleProfile": {
                "gender": "male",
                "ageGroup": "adult",
                "preferredStyles": ["smart casual"],
                "favoriteColors": ["navy", "olive"],
                "budget": "$100-200",
                "occasionPreferences": ["brunch", "date night"],
                "bodyType": "athletic",
            },
            "recentMessages": [
                {"role": "user", "content": "I have brunch this weekend."},
                {"role": "assistant", "content": "Happy to help with brunch styling."},
            ],
        },
    }


def test_health_is_public(make_client: object) -> None:
    client = make_client(FakeProvider())  # type: ignore[attr-defined]
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["provider"] == "openai"


def test_generate_returns_contract(make_client: object) -> None:
    client = make_client(FakeProvider())  # type: ignore[attr-defined]
    response = client.post(GENERATE_URL, json=_payload(), headers=AUTH)
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    data = body["data"]
    assert data["content"]
    assert data["structured"]["title"] == "Cream blazer weekend look"
    assert len(data["structured"]["outfitItems"]) == 3
    assert data["meta"]["provider"] == "fake"
    assert data["meta"]["retryCount"] == 0


def test_generate_requires_service_key(make_client: object) -> None:
    client = make_client(FakeProvider())  # type: ignore[attr-defined]
    response = client.post(GENERATE_URL, json=_payload())
    assert response.status_code == 401


def test_generate_rejects_wrong_service_key(make_client: object) -> None:
    client = make_client(FakeProvider())  # type: ignore[attr-defined]
    response = client.post(GENERATE_URL, json=_payload(), headers={"Authorization": "Bearer wrong"})
    assert response.status_code == 401


def test_validation_error_returns_422(make_client: object) -> None:
    client = make_client(FakeProvider())  # type: ignore[attr-defined]
    response = client.post(GENERATE_URL, json={"message": ""}, headers=AUTH)
    assert response.status_code == 422
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert body["error"]["requestId"]


def test_provider_unavailable_maps_to_503(make_client: object) -> None:
    provider = FakeProvider(errors=[ProviderUnavailableError("down") for _ in range(3)])
    client = make_client(provider)  # type: ignore[attr-defined]
    response = client.post(GENERATE_URL, json=_payload(), headers=AUTH)
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "PROVIDER_UNAVAILABLE"


def test_invalid_llm_output_maps_to_502(make_client: object) -> None:
    provider = FakeProvider(responses=["this is not json", "still not json"])
    client = make_client(provider)  # type: ignore[attr-defined]
    response = client.post(GENERATE_URL, json=_payload(), headers=AUTH)
    assert response.status_code == 502
    assert response.json()["error"]["code"] == "RECOMMENDATION_ERROR"


def test_request_id_is_propagated(make_client: object) -> None:
    client = make_client(FakeProvider())  # type: ignore[attr-defined]
    response = client.post(
        GENERATE_URL,
        json=_payload(),
        headers={"Authorization": "Bearer test-shared-key", "x-request-id": "abc-123"},
    )
    assert response.status_code == 200
