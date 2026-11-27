"""Unit tests for the free Hugging Face Gradio VTON provider."""

from __future__ import annotations

import pytest
from app.config.settings import Settings
from app.tryon.provider_factory import build_try_on_provider
from app.tryon.providers.gradio_vton import GRADIO_PROVIDER_NAME, GradioVtonProvider


def test_factory_builds_gradio_provider_by_default() -> None:
    settings = Settings(ai_api_key="test-key")
    provider = build_try_on_provider(settings)
    assert isinstance(provider, GradioVtonProvider)
    assert provider.name == GRADIO_PROVIDER_NAME


@pytest.mark.asyncio
async def test_gradio_provider_downloads_and_calls_sync_runner(monkeypatch: pytest.MonkeyPatch) -> None:
    provider = GradioVtonProvider()

    async def fake_download(_client: object, url: str, _label: str) -> bytes:
        return b"fake-image-bytes:" + url.encode()

    def fake_sync(person_bytes: bytes, garment_bytes: bytes, category: str) -> tuple[bytes, str, str]:
        assert person_bytes.startswith(b"fake-image-bytes:")
        assert garment_bytes.startswith(b"fake-image-bytes:")
        assert category == "upper_body"
        return b"\x89PNG\r\n\x1a\nresult", "image/png", "yisol/IDM-VTON"

    monkeypatch.setattr(provider, "_download", fake_download)
    monkeypatch.setattr(provider, "_run_gradio_sync", fake_sync)

    res = await provider.generate(
        person_url="https://example.com/person.jpg",
        garment_url="https://example.com/garment.jpg",
        category="upper_body",
        timeout_s=10.0,
    )
    assert res.image_bytes.startswith(b"\x89PNG")
    assert res.mime_type == "image/png"
    assert res.provider_ref == "yisol/IDM-VTON"
