"""LLM provider registry.

The factory looks up the configured provider by name here. Adding a provider is
a one-line registry entry; no controller or service changes are needed.
"""

from app.providers.base import (
    BaseProvider,
    ProviderConfig,
    ProviderResponse,
    ProviderUsage,
)
from app.providers.claude_provider import ClaudeProvider
from app.providers.gemini_provider import GeminiProvider
from app.providers.groq_provider import GroqProvider
from app.providers.ollama_provider import OllamaProvider
from app.providers.openai_provider import OpenAIProvider

PROVIDER_REGISTRY: dict[str, type[BaseProvider]] = {
    "openai": OpenAIProvider,
    "groq": GroqProvider,
    "gemini": GeminiProvider,
    "claude": ClaudeProvider,
    "ollama": OllamaProvider,
}

__all__ = [
    "PROVIDER_REGISTRY",
    "BaseProvider",
    "ClaudeProvider",
    "GeminiProvider",
    "GroqProvider",
    "OllamaProvider",
    "OpenAIProvider",
    "ProviderConfig",
    "ProviderResponse",
    "ProviderUsage",
]
