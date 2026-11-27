"""Provider factory for virtual try-on (mirrors services/provider_factory.py)."""

from __future__ import annotations

from app.config.settings import Settings
from app.tryon.providers.base import TryOnProvider
from app.tryon.providers.fake import FakeTryOnProvider
from app.tryon.providers.gradio_vton import GRADIO_PROVIDER_NAME, GradioVtonProvider

TRY_ON_PROVIDER_FAKE = "fake"


def build_try_on_provider(settings: Settings) -> TryOnProvider:
    name = settings.try_on_provider
    if name == TRY_ON_PROVIDER_FAKE:
        return FakeTryOnProvider(delay_seconds=settings.try_on_fake_delay_seconds)
    if name == GRADIO_PROVIDER_NAME:
        return GradioVtonProvider(hf_token=settings.hf_token)
    raise ValueError(f"Unsupported TRY_ON_PROVIDER {name!r}")
