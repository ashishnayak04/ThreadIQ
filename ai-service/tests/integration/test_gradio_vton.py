"""Unit tests for the free Hugging Face Gradio VTON provider."""

from __future__ import annotations

import pytest
from app.config.settings import Settings
from app.tryon.provider_factory import build_try_on_provider
from app.tryon.providers.gradio_vton import GRADIO_PROVIDER_NAME, GradioVtonProvider


@pytest.mark.parametrize(
    "category, expected", [("TOP", "upper"), ("BOTTOM", "lower"), ("ONE_PIECE", "overall")]
)
def test_catvton_uses_editor_payload_and_correct_category(
    monkeypatch, tmp_path, category, expected
):
    import io
    import sys
    from types import SimpleNamespace

    from PIL import Image

    output = tmp_path / "result.png"
    image = Image.new("RGB", (512, 768), "blue")
    image.save(output)
    source = io.BytesIO()
    image.save(source, format="PNG")
    calls = []

    class Client:
        def __init__(self, space_id, **kwargs):
            calls.append(space_id)

        def predict(self, **kwargs):
            assert kwargs["cloth_type"] == expected
            assert kwargs["api_name"] == "/submit_function"
            assert kwargs["person_image"]["background"]
            mask = Image.open(kwargs["person_image"]["layers"][0])
            assert mask.getextrema() == (0, 0)
            return str(output)

        def submit(self, **kwargs):
            return SimpleNamespace(
                result=lambda timeout: self.predict(**kwargs), cancel=lambda: None
            )

    monkeypatch.setitem(
        sys.modules, "gradio_client", SimpleNamespace(Client=Client, handle_file=lambda p: p)
    )
    provider = GradioVtonProvider(
        spaces=("yisol/IDM-VTON", "zhengchong/CatVTON")
        if category != "TOP"
        else ("zhengchong/CatVTON",)
    )
    raw, mime, space = provider._run_gradio_sync(source.getvalue(), source.getvalue(), category)
    assert raw == output.read_bytes()
    assert mime == "image/png"
    assert space == "zhengchong/CatVTON"
    assert calls == ["zhengchong/CatVTON"]


def test_factory_builds_gradio_provider_by_default() -> None:
    settings = Settings(ai_api_key="test-key")
    provider = build_try_on_provider(settings)
    assert isinstance(provider, GradioVtonProvider)
    assert provider.name == GRADIO_PROVIDER_NAME


@pytest.mark.asyncio
async def test_gradio_provider_downloads_and_calls_sync_runner(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    provider = GradioVtonProvider()

    async def fake_download(_client: object, url: str, _label: str) -> bytes:
        return b"fake-image-bytes:" + url.encode()

    def fake_sync(
        person_bytes: bytes, garment_bytes: bytes, category: str, timeout_s: float
    ) -> tuple[bytes, str, str]:
        assert person_bytes.startswith(b"fake-image-bytes:")
        assert garment_bytes.startswith(b"fake-image-bytes:")
        assert category == "TOP"
        return b"\x89PNG\r\n\x1a\nresult", "image/png", "yisol/IDM-VTON"

    monkeypatch.setattr(provider, "_download", fake_download)
    monkeypatch.setattr(provider, "_run_gradio_sync", fake_sync)

    res = await provider.generate(
        person_url="https://example.com/person.jpg",
        garment_url="https://example.com/garment.jpg",
        category="TOP",
        timeout_s=10.0,
    )
    assert res.image_bytes.startswith(b"\x89PNG")
    assert res.mime_type == "image/png"
    assert res.provider_ref == "yisol/IDM-VTON"
