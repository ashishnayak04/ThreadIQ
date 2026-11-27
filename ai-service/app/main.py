"""Application entrypoint.

``create_app`` assembles the FastAPI application: structured logging, request-id
correlation, access logging, CORS (optional), exception handlers, and routers.
The module-level ``app`` is what uvicorn serves.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.config.logging import setup_logging
from app.config.settings import get_settings
from app.dependencies.container import get_prompt_repository
from app.middleware.error_handler import register_exception_handlers
from app.middleware.logging import AccessLogMiddleware
from app.middleware.request_id import RequestIdMiddleware
from app.routers import health, recommendations, studio, try_on

AI_API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    del app  # the application object is not needed during startup
    settings = get_settings()
    get_prompt_repository(settings)  # fail fast if prompt templates are missing
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    setup_logging(settings.log_level, app_env=settings.app_env)

    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        lifespan=lifespan,
        docs_url="/docs" if settings.debug else None,
        redoc_url="/redoc" if settings.debug else None,
    )

    app.add_middleware(AccessLogMiddleware)
    app.add_middleware(RequestIdMiddleware)
    if settings.cors_origin_list:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origin_list,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    register_exception_handlers(app)

    app.include_router(health.router)
    app.include_router(recommendations.router, prefix=AI_API_PREFIX)
    app.include_router(try_on.router, prefix=AI_API_PREFIX)
    app.include_router(studio.router, prefix=AI_API_PREFIX)

    return app


app = create_app()


def run() -> None:
    """Entry point for the ``threadiq-ai`` console script."""
    settings = get_settings()
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        log_level=settings.log_level,
    )


if __name__ == "__main__":
    run()
