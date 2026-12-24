from __future__ import annotations

import os

import pytest
from app.config.settings import Settings
from pydantic import ValidationError

os.environ.setdefault("AI_PROVIDER", "openai")


def test_valid_openai_settings() -> None:
    settings = Settings(_env_file=None, ai_provider="openai", ai_api_key="k")
    assert settings.provider == "openai"


def test_unsupported_provider_fails_fast() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, ai_provider="huggingface", ai_api_key="k")


def test_openai_requires_api_key() -> None:
    with pytest.raises(ValidationError, match="AI_API_KEY"):
        Settings(_env_file=None, ai_provider="openai", ai_api_key=None)


def test_ollama_does_not_require_api_key() -> None:
    settings = Settings(_env_file=None, ai_provider="ollama", ai_api_key=None)
    assert settings.ai_api_key is None


def test_temperature_out_of_range_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, ai_provider="groq", ai_api_key="k", ai_temperature=2.5)


def test_max_tokens_must_be_positive() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, ai_provider="groq", ai_api_key="k", ai_max_tokens=0)


def test_negative_retries_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, ai_provider="groq", ai_api_key="k", ai_max_retries=-1)


def test_cors_origin_list() -> None:
    settings = Settings(_env_file=None, ai_provider="ollama", cors_origins="http://a, http://b")
    assert settings.cors_origin_list == ["http://a", "http://b"]


def test_production_requires_shared_service_secret() -> None:
    with pytest.raises(ValidationError, match="AI_SERVICE_API_KEY"):
        Settings(_env_file=None, app_env="production", ai_provider="ollama", ai_service_api_key=None)

    settings = Settings(
        _env_file=None, app_env="production", ai_provider="ollama", ai_service_api_key="test-" * 8
    )
    assert settings.app_env == "production"
