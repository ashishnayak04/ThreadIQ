from __future__ import annotations

import pytest
from app.config.settings import Settings
from app.exceptions.errors import ProviderConfigurationError
from app.services.provider_factory import CircuitBreakerProvider, build_provider


def test_builds_circuit_breaker_provider() -> None:
    settings = Settings(_env_file=None, ai_provider="openai", ai_api_key="k")
    provider = build_provider(settings)
    assert isinstance(provider, CircuitBreakerProvider)
    assert provider.name == "openai"


def test_unknown_provider_raises(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(_env_file=None, ai_provider="openai", ai_api_key="k")
    monkeypatch.setattr("app.services.provider_factory.PROVIDER_REGISTRY", {})
    with pytest.raises(ProviderConfigurationError):
        build_provider(settings)


def test_ollama_defaults() -> None:
    from app.providers import OllamaProvider
    from app.providers.base import ProviderConfig

    provider = OllamaProvider(ProviderConfig())
    assert provider.base_url == "http://localhost:11434/v1"
    assert provider.supports_json_mode is False


def test_groq_requires_key() -> None:
    from app.providers import GroqProvider
    from app.providers.base import ProviderConfig

    with pytest.raises(ValueError):
        GroqProvider(ProviderConfig())
