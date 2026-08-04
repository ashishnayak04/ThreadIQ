"""Provider abstraction.

Controllers and services depend on ``BaseProvider`` and never know which LLM
vendor is active. Each concrete provider is responsible for translating its own
SDK/HTTP exceptions into the AI Engine's domain errors so nothing provider-
specific leaks past this layer.
"""

from __future__ import annotations

import abc
from dataclasses import dataclass


@dataclass(frozen=True)
class ProviderConfig:
    api_key: str | None = None
    base_url: str | None = None
    model: str | None = None
    temperature: float = 0.7
    max_tokens: int = 2048
    timeout_seconds: float = 15.0


@dataclass(frozen=True)
class ProviderUsage:
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    total_tokens: int | None = None


@dataclass(frozen=True)
class ProviderResponse:
    content: str
    model: str
    usage: ProviderUsage | None = None
    finish_reason: str | None = None


class BaseProvider(abc.ABC):
    """Abstraction over any chat-completion LLM provider.

    Subclasses must:
    - pick a concrete ``name`` and ``default_model``;
    - implement ``complete`` returning a ``ProviderResponse``;
    - translate transport/API failures into ``AITimeoutError``,
      ``RateLimitError``, or ``ProviderUnavailableError``.
    """

    name: str = "base"
    default_model: str = ""
    default_base_url: str | None = None
    supports_json_mode: bool = True

    def __init__(self, config: ProviderConfig) -> None:
        self._config = config
        self.model: str = config.model or self.default_model
        self._temperature = config.temperature
        self._max_tokens = config.max_tokens
        self._timeout_seconds = config.timeout_seconds

    @property
    def base_url(self) -> str | None:
        return self._config.base_url or self.default_base_url

    @abc.abstractmethod
    async def complete(
        self,
        *,
        system: str,
        user: str,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> ProviderResponse:
        """Generate a completion for the given system + user prompt."""

    def _effective_temperature(self, temperature: float | None) -> float:
        return self._temperature if temperature is None else temperature

    def _effective_max_tokens(self, max_tokens: int | None) -> int:
        return self._max_tokens if max_tokens is None else max_tokens
