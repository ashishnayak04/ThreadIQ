"""Groq provider - an OpenAI-compatible endpoint, so it shares the OpenAI client."""

from __future__ import annotations

from app.providers.base import ProviderConfig
from app.providers.openai_provider import OpenAIProvider


class GroqProvider(OpenAIProvider):
    name = "groq"
    default_model = "llama-3.3-70b-versatile"
    default_base_url = "https://api.groq.com/openai/v1"

    def __init__(self, config: ProviderConfig) -> None:
        if config.api_key is None:
            raise ValueError("GROQ requires an API key")
        super().__init__(config)
