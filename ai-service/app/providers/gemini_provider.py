"""Gemini provider over the Google Generative Language REST API."""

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

_GEMINI_API_VERSION = "v1beta"
_DEFAULT_URL = "https://generativelanguage.googleapis.com"


class GeminiProvider(BaseProvider):
    name = "gemini"
    default_model = "gemini-2.0-flash"

    def __init__(self, config: ProviderConfig) -> None:
        super().__init__(config)
        if config.api_key is None:
            raise ProviderConfigurationError("Gemini requires an API key")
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
        url = f"{self.base_url}/{_GEMINI_API_VERSION}/models/{self.model}:generateContent"
        payload: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": f"{system}\n\n{user}"}]}],
            "generationConfig": {
                "temperature": self._effective_temperature(temperature),
                "maxOutputTokens": self._effective_max_tokens(max_tokens),
                "responseMimeType": "application/json",
            },
        }
        headers = {"x-goog-api-key": self._api_key}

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
        content = self._extract_text(data)
        usage = self._extract_usage(data)
        return ProviderResponse(
            content=content,
            model=self.model,
            usage=usage,
            finish_reason=self._extract_finish_reason(data),
        )

    @staticmethod
    def _extract_text(data: dict[str, Any]) -> str:
        candidates = data.get("candidates") or []
        if not candidates:
            return ""
        parts = candidates[0].get("content", {}).get("parts") or []
        return "".join(part.get("text", "") for part in parts)

    @staticmethod
    def _extract_usage(data: dict[str, Any]) -> ProviderUsage | None:
        meta = data.get("usageMetadata") or {}
        prompt = meta.get("promptTokenCount")
        completion = meta.get("candidatesTokenCount")
        total = meta.get("totalTokenCount")
        if prompt is None and completion is None and total is None:
            return None
        return ProviderUsage(
            prompt_tokens=prompt,
            completion_tokens=completion,
            total_tokens=total,
        )

    @staticmethod
    def _extract_finish_reason(data: dict[str, Any]) -> str | None:
        candidates = data.get("candidates") or []
        if not candidates:
            return None
        reason = candidates[0].get("finishReason")
        return reason if isinstance(reason, str) else None
