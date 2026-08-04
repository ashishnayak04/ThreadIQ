"""Access-log middleware: one structured JSON line per HTTP request.

Logs metadata only (method, path, status, latency) - never bodies, which may
contain user content.
"""

from __future__ import annotations

import time

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from app.config.logging import get_logger

logger = get_logger("http")


class AccessLogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        started = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            return response
        finally:
            latency_ms = round((time.perf_counter() - started) * 1000)
            logger.info(
                "http.request.complete",
                extra={
                    "requestId": getattr(request.state, "request_id", "-"),
                    "method": request.method,
                    "path": request.url.path,
                    "status": status,
                    "latencyMs": latency_ms,
                },
            )
