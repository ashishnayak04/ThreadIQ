"""Liveness probe."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app import __version__
from app.config.settings import Settings, get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health(settings: Settings = Depends(get_settings)) -> dict[str, str]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": __version__,
        "environment": settings.app_env,
        "provider": settings.ai_provider,
    }
