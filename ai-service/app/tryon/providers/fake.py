"""Deterministic fake try-on provider for tests and local development.

Downloads both inputs (proving the signed URLs work), then returns a
pure-Python generated PNG so the full pipeline can be exercised without a
GPU or third-party API and without adding image-library dependencies.
"""

from __future__ import annotations

import struct
import time
import zlib

import httpx

from app.tryon.providers.base import TryOnFailure, TryOnResult
from app.tryon.schemas import TryOnCategory

FAKE_PROVIDER_NAME = "fake"
OUTPUT_SIZE = 640


def build_placeholder_png(size: int = OUTPUT_SIZE, seed: int = 0) -> bytes:
    """Build a valid solid-ish PNG using only the stdlib."""
    width = height = size
    # Chalk background with a subtle seed-based band so outputs differ per job.
    band = 40 + (seed % 80)
    rows = bytearray()
    for y in range(height):
        rows.append(0)  # filter: None
        for x in range(width):
            if band <= y < band + 120 and 80 <= x < width - 80:
                rows.extend((20, 19, 18))  # ink garment block
            else:
                rows.extend((250, 248, 245))  # chalk

    def chunk(kind: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(bytes(rows), 6)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


class FakeTryOnProvider:
    name = FAKE_PROVIDER_NAME

    def __init__(self, *, delay_seconds: float = 0.2, client: httpx.AsyncClient | None = None):
        self._delay = delay_seconds
        self._client = client

    async def generate(
        self,
        *,
        person_url: str,
        garment_url: str,
        category: TryOnCategory,
        timeout_s: float,
    ) -> TryOnResult:
        start = time.monotonic()
        seed = zlib.crc32(f"{person_url}:{garment_url}:{category}".encode()) & 0xFF
        owns_client = self._client is None
        client = self._client or httpx.AsyncClient(timeout=timeout_s)
        try:
            for label, url in (("person", person_url), ("garment", garment_url)):
                response = await client.get(url)
                if response.status_code != 200:
                    raise TryOnProviderInputError(f"Failed to download {label} image")
                if not response.content:
                    raise TryOnProviderInputError(f"{label} image is empty")
            if self._delay > 0:
                await _sleep(self._delay)
            png = build_placeholder_png(OUTPUT_SIZE, seed)
            elapsed_ms = int((time.monotonic() - start) * 1000)
            return TryOnResult(
                image_bytes=png,
                mime_type="image/png",
                duration_ms=elapsed_ms,
                provider_ref=f"fake-{seed:02x}",
            )
        finally:
            if owns_client:
                await client.aclose()


class TryOnProviderInputError(Exception):
    """Raised when inputs cannot be fetched or are unusable."""


async def _sleep(seconds: float) -> None:
    import asyncio

    await asyncio.sleep(seconds)


__all__ = [
    "FAKE_PROVIDER_NAME",
    "FakeTryOnProvider",
    "TryOnFailure",
    "TryOnProviderInputError",
    "build_placeholder_png",
]
