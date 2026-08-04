"""Retry with exponential backoff and jitter for transient provider failures.

Only transient failures are retried: provider unavailability, upstream rate
limits, and timeouts. Validation failures (``RecommendationError``,
``PromptValidationError``, ``ContextError``) are never retried, because
retrying cannot fix a deterministically bad output.
"""

from __future__ import annotations

import asyncio
import logging
import random
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from app.exceptions.errors import (
    AITimeoutError,
    ProviderUnavailableError,
    RateLimitError,
)
from app.utils.circuit_breaker import CircuitOpenError

_RETRYABLE_TYPES: tuple[type[Exception], ...] = (
    ProviderUnavailableError,
    RateLimitError,
    AITimeoutError,
)


def is_retryable_error(error: BaseException) -> bool:
    """True only for transient, retryable failures.

    ``CircuitOpenError`` is deliberately excluded even though it subclasses
    ``ProviderUnavailableError``: retrying a circuit-rejected request would
    defeat the breaker's purpose.
    """
    if isinstance(error, CircuitOpenError):
        return False
    return isinstance(error, _RETRYABLE_TYPES)


@dataclass(frozen=True)
class RetryPolicy:
    """Backoff policy: delay = min(base * 2**attempt, max) + jitter."""

    max_retries: int = 2
    base_delay: float = 0.5
    max_delay: float = 8.0
    jitter: float = 0.5


@dataclass
class RetryTracker:
    """Mutable attempt counter so callers can report retry counts in meta."""

    attempts: int = 0


async def with_retries[T](
    operation: Callable[[], Awaitable[T]],
    *,
    policy: RetryPolicy,
    logger: logging.Logger,
    request_id: str,
    is_retryable: Callable[[BaseException], bool] = is_retryable_error,
    tracker: RetryTracker | None = None,
) -> T:
    """Run ``operation``, retrying transient failures up to ``max_retries``."""
    attempt = 0
    while True:
        if tracker is not None:
            tracker.attempts = attempt + 1
        try:
            return await operation()
        except Exception as exc:
            if not is_retryable(exc) or attempt >= policy.max_retries:
                raise
            delay = min(policy.base_delay * (2**attempt), policy.max_delay)
            delay += random.uniform(0.0, policy.jitter * delay)
            attempt += 1
            logger.warning(
                "ai.provider.retry",
                extra={
                    "requestId": request_id,
                    "attempt": attempt,
                    "maxRetries": policy.max_retries,
                    "backoffMs": round(delay * 1000),
                    "error": type(exc).__name__,
                },
            )
            await asyncio.sleep(delay)


__all__ = [
    "RetryPolicy",
    "RetryTracker",
    "is_retryable_error",
    "with_retries",
]
