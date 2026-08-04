from __future__ import annotations

import asyncio
import logging

import pytest
from app.exceptions.errors import ProviderUnavailableError
from app.utils.circuit_breaker import (
    CircuitBreaker,
    CircuitBreakerConfig,
    CircuitOpenError,
    CircuitState,
)

logger = logging.getLogger("test.circuit")
logger.addHandler(logging.NullHandler())


async def _failing() -> None:
    raise ProviderUnavailableError("down")


async def test_opens_after_failure_threshold() -> None:
    breaker = CircuitBreaker(CircuitBreakerConfig(failure_threshold=2), logger=logger)
    for _ in range(2):
        with pytest.raises(ProviderUnavailableError):
            await breaker.call(_failing)
    assert breaker.state is CircuitState.OPEN


async def test_rejects_while_open() -> None:
    breaker = CircuitBreaker(CircuitBreakerConfig(failure_threshold=1), logger=logger)
    with pytest.raises(ProviderUnavailableError):
        await breaker.call(_failing)
    assert breaker.state is CircuitState.OPEN

    with pytest.raises(CircuitOpenError):
        await breaker.call(_failing)


async def test_recovers_after_reset_timeout() -> None:
    breaker = CircuitBreaker(
        CircuitBreakerConfig(
            failure_threshold=1,
            reset_timeout_seconds=0.02,
            success_threshold=1,
        ),
        logger=logger,
    )
    with pytest.raises(ProviderUnavailableError):
        await breaker.call(_failing)
    assert breaker.state is CircuitState.OPEN

    await asyncio.sleep(0.03)

    async def ok() -> str:
        return "fine"

    result = await breaker.call(ok)
    assert result == "fine"
    assert breaker.state is CircuitState.CLOSED


async def test_stays_closed_on_success() -> None:
    breaker = CircuitBreaker(CircuitBreakerConfig(failure_threshold=2), logger=logger)

    async def ok() -> str:
        return "fine"

    for _ in range(3):
        assert await breaker.call(ok) == "fine"
    assert breaker.state is CircuitState.CLOSED
