"""Global exception handlers.

Every failure - domain errors, validation errors, and unexpected exceptions -
is rendered as the same ``{ success: false, error: { code, message, requestId } }``
envelope. Stack traces are logged server-side and never returned to clients.
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.config.logging import get_logger, request_id_var
from app.exceptions.errors import AIEngineError
from app.schemas.responses import ApiErrorBody, ApiErrorDetail

logger = get_logger("errors")


def _current_request_id(request: Request) -> str:
    return request_id_var.get() or getattr(request.state, "request_id", "-")


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AIEngineError)
    async def _handle_ai_error(request: Request, exc: AIEngineError) -> JSONResponse:
        request_id = _current_request_id(request)
        logger.error(
            "ai.error",
            extra={"requestId": request_id, "code": exc.code, "errorMessage": exc.message},
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(exc.code, exc.message, request_id),
        )

    @app.exception_handler(RequestValidationError)
    async def _handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        request_id = _current_request_id(request)
        detail = _sanitize_validation_detail(exc.errors())
        logger.warning(
            "request.validation_error",
            extra={"requestId": request_id, "detail": detail},
        )
        return JSONResponse(
            status_code=422,
            content=_error_payload("VALIDATION_ERROR", "Request validation failed", request_id),
        )

    @app.exception_handler(Exception)
    async def _handle_unexpected(request: Request, exc: Exception) -> JSONResponse:
        request_id = _current_request_id(request)
        logger.critical("unhandled_error", exc_info=exc, extra={"requestId": request_id})
        return JSONResponse(
            status_code=500,
            content=_error_payload("INTERNAL_ERROR", "An unexpected error occurred", request_id),
        )


def _sanitize_validation_detail(errors: Sequence[Any]) -> list[dict[str, Any]]:
    """Strip inputs/context from validation errors so no user content is logged."""
    return [
        {
            "type": error.get("type"),
            "loc": error.get("loc"),
            "msg": error.get("msg"),
        }
        for error in errors
    ]


def _error_payload(code: str, message: str, request_id: str) -> dict[str, Any]:
    body = ApiErrorBody(error=ApiErrorDetail(code=code, message=message, requestId=request_id))
    return body.model_dump(mode="json")
