"""A small in-memory async circuit breaker.

Protects the upstream LLM provider from being hammered while it is failing.
States: CLOSED (normal) -> OPEN (after N consecutive failures) -> HALF_OPEN
(one trial allowed after the reset timeout) -> CLOSED on success or OPEN on
failure.

The breaker is deliberately dependency-free and process-local; a distributed
breaker (Redis) can replace it later without touching the provider layer.
"""

from __future__ import annotations

import asyncio
import enum
import logging
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import TypeVar

from app.exceptions.errors import ProviderUnavailableError

T = TypeVar("T")


class CircuitOpenError(ProviderUnavailableError):
    """Raised when a request is rejected while the circuit is open.

    Deliberately a subclass of ``ProviderUnavailableError`` so callers that
    map provider failures keep working, but it is *not* retryable: retrying a
    rejected request is exactly what the breaker is trying to prevent.
    """

    code = "CIRCUIT_OPEN"

    def __init__(self, state: str) -> None:
        super().__init__(f"Circuit breaker is {state}; upstream request blocked")
        self.state = state


class CircuitState(enum.StrEnum):
    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"


@dataclass(frozen=True)
class CircuitBreakerConfig:
    failure_threshold: int = 3
    reset_timeout_seconds: float = 30.0
    success_threshold: int = 1


class CircuitBreaker:
    """Async circuit breaker guarding a callable that returns an awaitable."""

    def __init__(self, config: CircuitBreakerConfig, *, logger: logging.Logger) -> None:
        self._config = config
        self._logger = logger
        self._state = CircuitState.CLOSED
        self._consecutive_failures = 0
        self._consecutive_successes = 0
        self._opened_at = 0.0
        self._trial_in_flight = False
        self._lock = asyncio.Lock()

    @property
    def state(self) -> CircuitState:
        return self._state

    async def call(self, fn: Callable[[], Awaitable[T]]) -> T:
        await self._check_available()
        try:
            result = await fn()
        except Exception:
            await self._record_failure()
            raise
        await self._record_success()
        return result

    async def _check_available(self) -> None:
        async with self._lock:
            if self._state is CircuitState.CLOSED:
                return
            if self._state is CircuitState.HALF_OPEN:
                if self._trial_in_flight:
                    raise CircuitOpenError(self._state.value)
                self._trial_in_flight = True
                return
            if time.monotonic() - self._opened_at >= self._config.reset_timeout_seconds:
                self._state = CircuitState.HALF_OPEN
                self._trial_in_flight = True
                self._consecutive_successes = 0
                self._logger.info("circuit.breaker.half_open")
                return
            raise CircuitOpenError(self._state.value)

    async def _record_failure(self) -> None:
        async with self._lock:
            self._trial_in_flight = False
            self._consecutive_successes = 0
            self._consecutive_failures += 1
            if self._state is CircuitState.HALF_OPEN or (
                self._state is CircuitState.CLOSED
                and self._consecutive_failures >= self._config.failure_threshold
            ):
                self._state = CircuitState.OPEN
                self._opened_at = time.monotonic()
                self._logger.warning(
                    "circuit.breaker.opened",
                    extra={"consecutiveFailures": self._consecutive_failures},
                )

    async def _record_success(self) -> None:
        async with self._lock:
            self._trial_in_flight = False
            if self._state is CircuitState.HALF_OPEN:
                self._consecutive_successes += 1
                if self._consecutive_successes >= self._config.success_threshold:
                    self._state = CircuitState.CLOSED
                    self._consecutive_failures = 0
                    self._consecutive_successes = 0
                    self._logger.info("circuit.breaker.closed")
            else:
                self._consecutive_failures = 0


__all__ = [
    "CircuitBreaker",
    "CircuitBreakerConfig",
    "CircuitOpenError",
    "CircuitState",
]
