"""Structured JSON logging with request-id correlation.

Every log line is a single JSON object carrying the request id (from a
contextvar set by the request-id middleware), the event name, level, and any
extra structured fields a caller passes via ``extra={...}``.

Rule: never log raw prompts, user messages, or API keys. The engine logs
metadata only (sizes, latency, provider, counts); ``app.utils.redaction`` is
available as a safety net for any diagnostic string that must be logged.
"""

from __future__ import annotations

import json
import logging
import sys
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any

request_id_var: ContextVar[str] = ContextVar("request_id", default="-")

_STANDARD_RECORD_KEYS: frozenset[str] = frozenset(
    {
        "name",
        "msg",
        "args",
        "levelname",
        "levelno",
        "pathname",
        "filename",
        "module",
        "exc_info",
        "exc_text",
        "stack_info",
        "lineno",
        "funcName",
        "created",
        "msecs",
        "relativeCreated",
        "thread",
        "threadName",
        "processName",
        "process",
        "taskName",
    }
)


class JsonFormatter(logging.Formatter):
    """Render a LogRecord as a single-line JSON object."""

    def formatTime(self, record: logging.LogRecord, datefmt: str | None = None) -> str:
        ts = datetime.fromtimestamp(record.created, tz=UTC)
        return ts.strftime(datefmt or "%Y-%m-%dT%H:%M:%S.%fZ")

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S.%fZ"),
            "level": record.levelname.lower(),
            "logger": record.name,
            "requestId": request_id_var.get(),
            "event": record.getMessage(),
        }
        for key, value in record.__dict__.items():
            if key not in _STANDARD_RECORD_KEYS and key not in payload:
                payload[key] = value
        if record.exc_info:
            payload["stack"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str, separators=(",", ":"))


def setup_logging(level: str, *, app_env: str = "development") -> logging.Logger:
    """Configure the ``threadiq`` logger once and return it."""
    del app_env  # reserved for future per-environment formatting
    logger = logging.getLogger("threadiq")
    logger.setLevel(level.upper())
    logger.propagate = False
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(JsonFormatter())
        logger.addHandler(handler)
    return logger


def get_logger(name: str = "threadiq") -> logging.Logger:
    """Return a child logger under the ``threadiq`` namespace."""
    return logging.getLogger(f"threadiq.{name}")


__all__ = ["JsonFormatter", "get_logger", "request_id_var", "setup_logging"]
