from __future__ import annotations

import logging

import pytest
from app.exceptions.errors import ProviderUnavailableError, RecommendationError
from app.utils.circuit_breaker import CircuitOpenError
from app.utils.retry import RetryPolicy, RetryTracker, is_retryable_error, with_retries

logger = logging.getLogger("test.retry")
logger.addHandler(logging.NullHandler())


async def test_success_no_retry() -> None:
    calls = 0

    async def op() -> str:
        nonlocal calls
        calls += 1
        return "ok"

    result = await with_retries(
        op, policy=RetryPolicy(max_retries=3), logger=logger, request_id="r"
    )
    assert result == "ok"
    assert calls == 1


async def test_transient_error_retried_then_succeeds() -> None:
    calls = 0

    async def op() -> str:
        nonlocal calls
        calls += 1
        if calls < 3:
            raise ProviderUnavailableError("down")
        return "ok"

    result = await with_retries(
        op,
        policy=RetryPolicy(max_retries=3, base_delay=0.001, jitter=0.0),
        logger=logger,
        request_id="r",
    )
    assert result == "ok"
    assert calls == 3


async def test_validation_error_is_not_retried() -> None:
    calls = 0

    async def op() -> None:
        nonlocal calls
        calls += 1
        raise RecommendationError("bad output")

    with pytest.raises(RecommendationError):
        await with_retries(op, policy=RetryPolicy(max_retries=3), logger=logger, request_id="r")
    assert calls == 1


async def test_exhaustion_raises_last_error() -> None:
    calls = 0

    async def op() -> None:
        nonlocal calls
        calls += 1
        raise ProviderUnavailableError("down")

    with pytest.raises(ProviderUnavailableError):
        await with_retries(
            op,
            policy=RetryPolicy(max_retries=2, base_delay=0.001, jitter=0.0),
            logger=logger,
            request_id="r",
        )
    assert calls == 3


async def test_tracker_counts_attempts() -> None:
    calls = 0
    tracker = RetryTracker()

    async def op() -> str:
        nonlocal calls
        calls += 1
        if calls == 1:
            raise ProviderUnavailableError("down")
        return "ok"

    result = await with_retries(
        op,
        policy=RetryPolicy(max_retries=2, base_delay=0.001, jitter=0.0),
        logger=logger,
        request_id="r",
        tracker=tracker,
    )
    assert result == "ok"
    assert tracker.attempts == 2


def test_circuit_open_error_is_not_retryable() -> None:
    assert is_retryable_error(CircuitOpenError("open")) is False
    assert is_retryable_error(ProviderUnavailableError("x")) is True
