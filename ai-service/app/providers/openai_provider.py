"""OpenAI provider over the official OpenAI SDK (OpenAI-compatible API)."""

from __future__ import annotations

from typing import Any, cast

import httpx
from openai import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AsyncOpenAI,
)
from openai import (
    RateLimitError as OpenAIRateLimitError,
)

from app.exceptions.errors import AITimeoutError, ProviderUnavailableError, RateLimitError
from app.providers.base import BaseProvider, ProviderConfig, ProviderResponse, ProviderUsage


class OpenAIProvider(BaseProvider):
    name = "openai"
    default_model = "gpt-4o-mini"

    def __init__(self, config: ProviderConfig) -> None:
        super().__init__(config)
        timeout = httpx.Timeout(self._timeout_seconds)
        self._client: AsyncOpenAI = AsyncOpenAI(
            api_key=config.api_key or "not-set",
            base_url=self.base_url or None,
            timeout=self._timeout_seconds,
            max_retries=0,
            # Explicit legacy-httpx transport keeps SDK upgrades compatible with our HTTP mocks.
            http_client=cast(Any, httpx.AsyncClient(timeout=timeout)),
        )

    async def complete(
        self,
        *,
        system: str,
        user: str,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> ProviderResponse:
        try:
            kwargs: dict[str, Any] = {}
            if self.supports_json_mode:
                kwargs["response_format"] = {"type": "json_object"}
            response = await self._client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                temperature=self._effective_temperature(temperature),
                max_tokens=self._effective_max_tokens(max_tokens),
                **kwargs,
            )
        except APITimeoutError as exc:
            raise AITimeoutError(f"{self.name} timed out", cause=exc) from exc
        except OpenAIRateLimitError as exc:
            raise RateLimitError(f"{self.name} rate limited", cause=exc) from exc
        except (APIStatusError, APIConnectionError) as exc:
            raise ProviderUnavailableError(f"{self.name} unavailable", cause=exc) from exc

        choice = response.choices[0]
        usage = response.usage
        return ProviderResponse(
            content=choice.message.content or "",
            model=response.model or self.model,
            usage=ProviderUsage(
                prompt_tokens=usage.prompt_tokens if usage else None,
                completion_tokens=usage.completion_tokens if usage else None,
                total_tokens=usage.total_tokens if usage else None,
            ),
            finish_reason=choice.finish_reason,
        )
