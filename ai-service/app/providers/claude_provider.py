"""Claude provider over the Anthropic Messages REST API."""

from __future__ import annotations

from typing import Any

import httpx

from app.exceptions.errors import (
    AITimeoutError,
    ProviderConfigurationError,
    ProviderUnavailableError,
    RateLimitError,
)
from app.providers.base import BaseProvider, ProviderConfig, ProviderResponse, ProviderUsage

_ANTHROPIC_VERSION = "2023-06-01"
_DEFAULT_URL = "https://api.anthropic.com"


class ClaudeProvider(BaseProvider):
    name = "claude"
    default_model = "claude-sonnet-4-5"

    def __init__(self, config: ProviderConfig) -> None:
        super().__init__(config)
        if config.api_key is None:
            raise ProviderConfigurationError("Claude requires an API key")
        self._api_key = config.api_key
        self._client = httpx.AsyncClient(timeout=self._timeout_seconds)

    @property
    def base_url(self) -> str | None:
        return self._config.base_url or _DEFAULT_URL

    async def complete(
        self,
        *,
        system: str,
        user: str,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> ProviderResponse:
        url = f"{self.base_url}/v1/messages"
        payload: dict[str, Any] = {
            "model": self.model,
            "system": system,
            "messages": [{"role": "user", "content": user}],
            "temperature": self._effective_temperature(temperature),
            "max_tokens": self._effective_max_tokens(max_tokens),
        }
        headers = {
            "x-api-key": self._api_key,
            "anthropic-version": _ANTHROPIC_VERSION,
            "content-type": "application/json",
        }

        try:
            response = await self._client.post(url, headers=headers, json=payload)
            response.raise_for_status()
        except httpx.TimeoutException as exc:
            raise AITimeoutError(f"{self.name} timed out", cause=exc) from exc
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 429:
                raise RateLimitError(f"{self.name} rate limited", cause=exc) from exc
            raise ProviderUnavailableError(f"{self.name} unavailable", cause=exc) from exc
        except httpx.HTTPError as exc:
            raise ProviderUnavailableError(f"{self.name} unavailable", cause=exc) from exc

        data = response.json()
        return ProviderResponse(
            content=self._extract_text(data),
            model=self.model,
            usage=self._extract_usage(data),
            finish_reason=data.get("stop_reason"),
        )

    @staticmethod
    def _extract_text(data: dict[str, Any]) -> str:
        blocks = data.get("content") or []
        return "".join(block.get("text", "") for block in blocks if block.get("type") == "text")

    @staticmethod
    def _extract_usage(data: dict[str, Any]) -> ProviderUsage | None:
        usage = data.get("usage") or {}
        prompt = usage.get("input_tokens")
        completion = usage.get("output_tokens")
        if prompt is None and completion is None:
            return None
        total = (prompt or 0) + (completion or 0)
        return ProviderUsage(
            prompt_tokens=prompt,
            completion_tokens=completion,
            total_tokens=total,
        )
