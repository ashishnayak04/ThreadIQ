"""Try-on orchestration service."""

from __future__ import annotations

import asyncio
import base64

from app.config.logging import get_logger
from app.tryon.providers.base import TryOnProvider, TryOnProviderBusyError
from app.tryon.providers.fake import TryOnProviderInputError
from app.tryon.schemas import TryOnDataOut, TryOnGenerateRequest
from app.tryon.tasks import TryOnTaskStore

PROVIDER_TIMEOUT_S = 90.0


class TryOnService:
    def __init__(
        self,
        *,
        provider: TryOnProvider,
        task_store: TryOnTaskStore,
        timeout_s: float = PROVIDER_TIMEOUT_S,
    ) -> None:
        self._provider = provider
        self._store = task_store
        self._timeout_s = timeout_s
        self._logger = get_logger("tryon")

    async def generate(self, payload: TryOnGenerateRequest, *, request_id: str) -> TryOnDataOut:
        existing = self._store.get(payload.jobId)
        if existing is not None and existing.status in ("QUEUED", "RUNNING", "SUCCEEDED"):
            return self._to_out(payload.jobId)

        self._store.create(payload.jobId)
        self._store.update(payload.jobId, status="QUEUED", provider=self._provider.name)

        asyncio.get_running_loop().create_task(
            self._run(payload, request_id=request_id),
            name=f"tryon-{payload.jobId}",
        )
        return self._to_out(payload.jobId)

    async def status(self, job_id: str) -> TryOnDataOut | None:
        if self._store.get(job_id) is None:
            return None
        return self._to_out(job_id)

    async def _run(self, payload: TryOnGenerateRequest, *, request_id: str) -> None:
        self._store.update(payload.jobId, status="RUNNING")
        self._logger.info(
            "tryon.generate.start",
            extra={"jobId": payload.jobId, "category": payload.category, "requestId": request_id},
        )
        try:
            result = await asyncio.wait_for(
                self._provider.generate(
                    person_url=payload.personUrl,
                    garment_url=payload.garmentUrl,
                    category=payload.category,
                    timeout_s=self._timeout_s,
                ),
                timeout=self._timeout_s + 5,
            )
        except TimeoutError:
            self._store.update(
                payload.jobId,
                status="FAILED",
                failure_reason="PROVIDER_TIMEOUT",
                failure_message="Generation timed out",
            )
            self._logger.warning("tryon.generate.timeout", extra={"jobId": payload.jobId})
        except TryOnProviderInputError as exc:
            self._store.update(
                payload.jobId,
                status="FAILED",
                failure_reason="INTERNAL_ERROR",
                failure_message=str(exc),
            )
            self._logger.warning("tryon.generate.input_error", extra={"jobId": payload.jobId})
        except TryOnProviderBusyError:
            self._store.update(
                payload.jobId,
                status="FAILED",
                failure_reason="PROVIDER_ERROR",
                failure_message="The try-on provider is at capacity. Please try again later.",
            )
            self._logger.warning("tryon.generate.capacity", extra={"jobId": payload.jobId})
        except Exception:
            self._store.update(
                payload.jobId,
                status="FAILED",
                failure_reason="PROVIDER_ERROR",
                failure_message="Provider failed to generate a result",
            )
            self._logger.exception("tryon.generate.error", extra={"jobId": payload.jobId})
        else:
            self._store.update(
                payload.jobId,
                status="SUCCEEDED",
                result_bytes=result.image_bytes,
                result_mime=result.mime_type,
                duration_ms=result.duration_ms,
                provider=self._provider.name,
            )
            self._logger.info(
                "tryon.generate.succeeded",
                extra={"jobId": payload.jobId, "durationMs": result.duration_ms},
            )

    def _to_out(self, job_id: str) -> TryOnDataOut:
        task = self._store.get(job_id)
        if task is None:
            return TryOnDataOut(jobId=job_id, status="QUEUED")
        result_b64: str | None = None
        if task.status == "SUCCEEDED" and task.result_bytes is not None:
            result_b64 = base64.b64encode(task.result_bytes).decode("ascii")
        return TryOnDataOut(
            jobId=task.job_id,
            status=task.status,
            provider=task.provider,
            durationMs=task.duration_ms,
            failureReason=task.failure_reason,
            failureMessage=task.failure_message,
            resultBase64=result_b64,
            resultMimeType=task.result_mime,
        )


__all__ = ["PROVIDER_TIMEOUT_S", "TryOnService"]
