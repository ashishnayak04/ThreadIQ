"""The RecommendationService orchestrates a full generation request.

The route layer calls exactly one method. Everything below is delegated to
single-purpose collaborators:

    ContextBuilder -> PromptBuilder -> RecommendationEngine -> ResponseFormatter

The service is also the observability boundary: it times the request and emits
structured, metadata-only log events (never prompt or user content).
"""

from __future__ import annotations

import logging
import time

from app.context.builder import ContextBuilder
from app.prompts.builder import PromptBuilder
from app.recommendation.engine import RecommendationEngine
from app.recommendation.formatter import ResponseFormatter
from app.schemas import RecommendationRequest
from app.schemas.responses import ApiSuccess


class RecommendationService:
    def __init__(
        self,
        *,
        context_builder: ContextBuilder,
        prompt_builder: PromptBuilder,
        engine: RecommendationEngine,
        formatter: ResponseFormatter,
        logger: logging.Logger,
        prompt_version: str,
    ) -> None:
        self._context_builder = context_builder
        self._prompt_builder = prompt_builder
        self._engine = engine
        self._formatter = formatter
        self._logger = logger
        self._prompt_version = prompt_version

    async def generate(self, request: RecommendationRequest, *, request_id: str) -> ApiSuccess:
        started = time.perf_counter()
        self._logger.info(
            "ai.generate.start",
            extra={"requestId": request_id, "sessionId": request.context.sessionId},
        )

        context = self._context_builder.build(request)
        result = await self._engine.generate(context, request.options)

        latency_ms = round((time.perf_counter() - started) * 1000)
        response = self._formatter.format(result, latency_ms=latency_ms)

        self._logger.info(
            "ai.generate.complete",
            extra={
                "requestId": request_id,
                "sessionId": request.context.sessionId,
                "provider": result.provider,
                "model": result.model,
                "promptVersion": result.promptVersion,
                "latencyMs": latency_ms,
                "retryCount": result.retryCount,
                "confidence": result.recommendation.confidence,
            },
        )
        return response
