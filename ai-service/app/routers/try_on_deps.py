"""DI helpers for the try-on router."""

from __future__ import annotations

from functools import lru_cache

from fastapi import Depends

from app.config.settings import Settings, get_settings
from app.tryon.provider_factory import build_try_on_provider
from app.tryon.providers.base import TryOnProvider
from app.tryon.service import TryOnService
from app.tryon.tasks import TryOnTaskStore, get_try_on_task_store


@lru_cache(maxsize=1)
def _try_on_provider_singleton(settings: Settings) -> TryOnProvider:
    return build_try_on_provider(settings)


def get_try_on_service(settings: Settings = Depends(get_settings)) -> TryOnService:
    return TryOnService(
        provider=_try_on_provider_singleton(settings),
        task_store=get_try_on_task_store(),
        timeout_s=settings.try_on_provider_timeout_s,
    )


__all__ = ["TryOnTaskStore", "get_try_on_service", "get_try_on_task_store"]
