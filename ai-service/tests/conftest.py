from __future__ import annotations

import os
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]

# Set environment BEFORE importing the app so configuration is valid at import time.
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("AI_PROVIDER", "openai")
os.environ.setdefault("AI_API_KEY", "test-key")
os.environ["AI_SERVICE_API_KEY"] = "test-shared-key"
os.environ["DEBUG"] = "false"
os.environ.setdefault("PROMPT_DIR", str(SERVICE_ROOT / "prompts"))
os.environ.setdefault("LOG_LEVEL", "warning")

import pytest  # noqa: E402
from app.config.settings import Settings, get_settings  # noqa: E402
from app.dependencies import container  # noqa: E402
from app.main import create_app  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from tests.fakes.fake_provider import FakeProvider  # noqa: E402


@pytest.fixture(autouse=True)
def isolate_settings_cache():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def settings() -> Settings:
    return get_settings()


@pytest.fixture
def fake_provider() -> FakeProvider:
    return FakeProvider()


@pytest.fixture
def make_client() -> object:
    apps: list[FastAPI] = []

    def _make(provider: FakeProvider) -> TestClient:
        application = create_app()
        application.dependency_overrides[container.get_provider] = lambda: provider
        apps.append(application)
        return TestClient(application)

    yield _make

    for application in apps:
        application.dependency_overrides.clear()
