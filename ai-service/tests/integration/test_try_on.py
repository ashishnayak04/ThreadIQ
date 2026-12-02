"""Integration tests for the virtual try-on router (fake provider)."""

from __future__ import annotations

import asyncio

from app.main import app
from app.routers.try_on_deps import get_try_on_service
from app.tryon.providers.base import TryOnProviderBusyError, TryOnResult
from app.tryon.schemas import TryOnCategory
from app.tryon.service import TryOnService
from app.tryon.tasks import TryOnTaskStore
from httpx import ASGITransport, AsyncClient

SERVICE_KEY = "test-shared-key"
AUTH = {"Authorization": f"Bearer {SERVICE_KEY}"}


class StubProvider:
    name = "stub"

    def __init__(self, *, fail: bool = False, delay: float = 0.0, busy: bool = False) -> None:
        self.fail = fail
        self.busy = busy
        self.delay = delay

    async def generate(
        self,
        *,
        person_url: str,
        garment_url: str,
        category: TryOnCategory,
        timeout_s: float,
    ) -> TryOnResult:
        if self.delay:
            await asyncio.sleep(self.delay)
        if self.fail:
            raise RuntimeError("provider exploded")
        if self.busy:
            raise TryOnProviderBusyError("private provider quota diagnostics")
        return TryOnResult(
            image_bytes=b"\x89PNG\r\n\x1a\n" + b"\x00" * 32,
            mime_type="image/png",
            duration_ms=5,
            provider_ref="stub-1",
        )


def _override_service(provider: StubProvider) -> None:
    store = TryOnTaskStore()
    service = TryOnService(provider=provider, task_store=store, timeout_s=2.0)
    app.dependency_overrides[get_try_on_service] = lambda: service


def _client() -> AsyncClient:
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test", headers=AUTH)


async def _wait_terminal(client: AsyncClient, job_id: str, timeout: float = 3.0) -> dict:
    deadline = asyncio.get_event_loop().time() + timeout
    while asyncio.get_event_loop().time() < deadline:
        res = await client.get(f"/api/v1/ai/try-on/status/{job_id}")
        assert res.status_code == 200
        data = res.json()["data"]
        if data["status"] in ("SUCCEEDED", "FAILED"):
            return data
        await asyncio.sleep(0.05)
    raise AssertionError("job did not reach a terminal state")


async def test_generate_requires_service_key() -> None:
    _override_service(StubProvider())
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as anon:
        res = await anon.post(
            "/api/v1/ai/try-on/generate",
            json={"jobId": "j1", "personUrl": "http://x/p.png", "garmentUrl": "http://x/g.png"},
        )
        assert res.status_code == 401

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"Authorization": "Bearer wrong"},
    ) as bad:
        res = await bad.post(
            "/api/v1/ai/try-on/generate",
            json={"jobId": "j2", "personUrl": "http://x/p.png", "garmentUrl": "http://x/g.png"},
        )
        assert res.status_code == 401


async def test_generate_and_status_lifecycle() -> None:
    _override_service(StubProvider())
    async with _client() as client:
        res = await client.post(
            "/api/v1/ai/try-on/generate",
            json={
                "jobId": "job-abc",
                "personUrl": "http://example.test/person.png",
                "garmentUrl": "http://example.test/garment.png",
                "category": "TOP",
            },
        )
        assert res.status_code == 202
        body = res.json()
        assert body["success"] is True
        assert body["data"]["jobId"] == "job-abc"
        assert body["data"]["status"] in ("QUEUED", "RUNNING", "SUCCEEDED")

        data = await _wait_terminal(client, "job-abc")
        assert data["status"] == "SUCCEEDED"
        assert data["resultBase64"]
        assert data["provider"] == "stub"


async def test_unknown_job_status_is_404() -> None:
    _override_service(StubProvider())
    async with _client() as client:
        res = await client.get("/api/v1/ai/try-on/status/missing-job")
        assert res.status_code == 404


async def test_provider_capacity_has_a_safe_actionable_message() -> None:
    _override_service(StubProvider(busy=True))
    async with _client() as client:
        response = await client.post(
            "/api/v1/ai/try-on/generate",
            json={
                "jobId": "capacity-job",
                "personUrl": "http://example.test/person.png",
                "garmentUrl": "http://example.test/garment.png",
            },
        )
        assert response.status_code == 202
        data = await _wait_terminal(client, "capacity-job")
        assert data["status"] == "FAILED"
        assert "at capacity" in data["failureMessage"]
        assert "private" not in data["failureMessage"]


async def test_provider_failure_maps_to_failed_status() -> None:
    _override_service(StubProvider(fail=True))
    async with _client() as client:
        res = await client.post(
            "/api/v1/ai/try-on/generate",
            json={
                "jobId": "job-fail",
                "personUrl": "http://example.test/person.png",
                "garmentUrl": "http://example.test/garment.png",
            },
        )
        assert res.status_code == 202
        data = await _wait_terminal(client, "job-fail")
        assert data["status"] == "FAILED"
        assert data["failureReason"] == "PROVIDER_ERROR"


async def test_generate_rejects_non_http_urls() -> None:
    _override_service(StubProvider())
    async with _client() as client:
        res = await client.post(
            "/api/v1/ai/try-on/generate",
            json={
                "jobId": "j",
                "personUrl": "file:///etc/passwd",
                "garmentUrl": "http://example.test/g.png",
            },
        )
        assert res.status_code == 422


async def test_generate_is_idempotent_while_running() -> None:
    _override_service(StubProvider(delay=0.3))
    payload = {
        "jobId": "job-idem",
        "personUrl": "http://example.test/person.png",
        "garmentUrl": "http://example.test/garment.png",
    }
    async with _client() as client:
        first = await client.post("/api/v1/ai/try-on/generate", json=payload)
        second = await client.post("/api/v1/ai/try-on/generate", json=payload)
        assert first.status_code == 202
        assert second.status_code == 202
        assert first.json()["data"]["jobId"] == second.json()["data"]["jobId"]
        data = await _wait_terminal(client, "job-idem", timeout=2.0)
        assert data["status"] == "SUCCEEDED"


async def test_fake_provider_generates_png() -> None:
    from app.tryon.providers.fake import FakeTryOnProvider, build_placeholder_png

    png = build_placeholder_png(64, seed=3)
    assert png[:8] == b"\x89PNG\r\n\x1a\n"

    provider = FakeTryOnProvider(delay_seconds=0)

    class _Resp:
        status_code = 200
        content = b"x" * 32

    class _Client:
        async def get(self, url: str) -> _Resp:
            return _Resp()

        async def aclose(self) -> None:
            return None

    provider._client = _Client()  # type: ignore[attr-defined]
    result = await provider.generate(
        person_url="http://example.test/p.png",
        garment_url="http://example.test/g.png",
        category="TOP",
        timeout_s=5,
    )
    assert result.mime_type == "image/png"
    assert result.image_bytes[:8] == b"\x89PNG\r\n\x1a\n"
