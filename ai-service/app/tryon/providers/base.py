"""Try-on provider adapter contract."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, runtime_checkable

from app.tryon.schemas import TryOnCategory, TryOnFailureReason


class TryOnProviderBusyError(RuntimeError):
    """The hosted provider has no available inference quota or capacity."""


@dataclass(frozen=True)
class TryOnResult:
    image_bytes: bytes
    mime_type: str
    duration_ms: int
    provider_ref: str | None = None


@dataclass(frozen=True)
class TryOnFailure:
    reason: TryOnFailureReason
    message: str


@runtime_checkable
class TryOnProvider(Protocol):
    """Adapter boundary so ThreadIQ is never coupled to one vendor."""

    name: str

    async def generate(
        self,
        *,
        person_url: str,
        garment_url: str,
        category: TryOnCategory,
        timeout_s: float,
    ) -> TryOnResult: ...
