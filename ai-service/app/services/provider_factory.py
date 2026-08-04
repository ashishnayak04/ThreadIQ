"""Provider construction: config -> concrete provider, wrapped in a circuit breaker."""

from __future__ import annotations

import logging
from typing import Any

from app.config.settings import Settings
from app.exceptions.errors import ProviderConfigurationError
from app.providers import PROVIDER_REGISTRY, BaseProvider, ProviderConfig
from app.utils.circuit_breaker import CircuitBreaker, CircuitBreakerConfig

logger = logging.getLogger("threadiq.providers")


class CircuitBreakerProvider(BaseProvider):
    """Decorates a provider with a circuit breaker.

    ``complete`` is guarded: while the circuit is open the request fails fast
    with ``CircuitOpenError`` instead of hammering a broken upstream. Stateless
    beyond the breaker, so it composes cleanly with retries above it.
    """

    def __init__(self, delegate: BaseProvider, breaker: CircuitBreaker) -> None:
        self._delegate = delegate
        self._breaker = breaker
        self.name = delegate.name
        self.model = delegate.model

    async def complete(
        self,
        *,
        system: str,
        user: str,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> Any:
        return await self._breaker.call(
            lambda: self._delegate.complete(
                system=system, user=user, temperature=temperature, max_tokens=max_tokens
            )
        )


def build_provider(settings: Settings) -> BaseProvider:
    """Build the configured provider and wrap it in a circuit breaker."""
    provider_cls = PROVIDER_REGISTRY.get(settings.ai_provider)
    if provider_cls is None:
        raise ProviderConfigurationError(f"unsupported provider {settings.ai_provider!r}")

    config = ProviderConfig(
        api_key=settings.ai_api_key,
        base_url=settings.ai_base_url,
        model=settings.ai_model,
        temperature=settings.ai_temperature,
        max_tokens=settings.ai_max_tokens,
        timeout_seconds=settings.ai_timeout_seconds,
    )

    try:
        delegate = provider_cls(config)
    except Exception as exc:
        raise ProviderConfigurationError(
            f"failed to build provider {settings.ai_provider!r}"
        ) from exc

    breaker = CircuitBreaker(
        CircuitBreakerConfig(
            failure_threshold=settings.circuit_breaker_failure_threshold,
            reset_timeout_seconds=settings.circuit_breaker_reset_timeout_seconds,
            success_threshold=settings.circuit_breaker_success_threshold,
        ),
        logger=logger,
    )
    return CircuitBreakerProvider(delegate, breaker)
