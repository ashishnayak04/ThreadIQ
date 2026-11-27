"""In-process try-on task registry.

MVP durability lives in the Node backend's Postgres rows; this map only tracks
execution progress for the active process. A restart loses in-flight tasks —
the Node poller then times the job out safely.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from threading import Lock

from app.tryon.schemas import TryOnFailureReason, TryOnProviderStatus

_TASK_TTL_SECONDS = 15 * 60


@dataclass
class TryOnTask:
    job_id: str
    status: TryOnProviderStatus = "QUEUED"
    provider: str | None = None
    duration_ms: int | None = None
    failure_reason: TryOnFailureReason | None = None
    failure_message: str | None = None
    result_bytes: bytes | None = None
    result_mime: str | None = None
    created_at: float = field(default_factory=time.monotonic)


class TryOnTaskStore:
    def __init__(self) -> None:
        self._tasks: dict[str, TryOnTask] = {}
        self._lock = Lock()

    def create(self, job_id: str) -> TryOnTask:
        with self._lock:
            self._evict_locked()
            task = TryOnTask(job_id=job_id)
            self._tasks[job_id] = task
            return task

    def get(self, job_id: str) -> TryOnTask | None:
        with self._lock:
            return self._tasks.get(job_id)

    def update(self, job_id: str, **fields: object) -> TryOnTask | None:
        with self._lock:
            task = self._tasks.get(job_id)
            if task is None:
                return None
            for key, value in fields.items():
                if hasattr(task, key):
                    setattr(task, key, value)
            return task

    def _evict_locked(self) -> None:
        cutoff = time.monotonic() - _TASK_TTL_SECONDS
        stale = [key for key, task in self._tasks.items() if task.created_at < cutoff]
        for key in stale:
            del self._tasks[key]


_STORE = TryOnTaskStore()


def get_try_on_task_store() -> TryOnTaskStore:
    return _STORE
