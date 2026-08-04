"""The Recommendation Engine orchestrates one generation.

Pipeline: prompt -> provider (retried, circuit-guarded) -> validate -> repair.

The engine depends on the ``BaseProvider`` abstraction and the ``PromptBuilder``
and ``RecommendationValidator``; it never calls an LLM vendor directly and
never contains business logic about users, sessions, or storage.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass

from app.config.logging import request_id_var
from app.context.schemas import BuiltContext
from app.exceptions.errors import RecommendationError
from app.models.enrichment import EnrichedRecommendation
from app.prompts.builder import PromptBuilder
from app.providers.base import BaseProvider, ProviderResponse
from app.recommendation.validator import RecommendationValidator, ValidationOutcome
from app.schemas import GenerateOptionsIn
from app.utils.retry import RetryPolicy, RetryTracker, with_retries


@dataclass(frozen=True)
class GenerationResult:
    recommendation: EnrichedRecommendation
    provider: str
    model: str
    retryCount: int
    promptVersion: str


class RecommendationEngine:
    """Turns a built context into a validated, enriched recommendation."""

    def __init__(
        self,
        *,
        prompt_builder: PromptBuilder,
        provider: BaseProvider,
        validator: RecommendationValidator,
        retry_policy: RetryPolicy,
        prompt_version: str,
        logger: logging.Logger,
    ) -> None:
        self._prompt_builder = prompt_builder
        self._provider = provider
        self._validator = validator
        self._retry_policy = retry_policy
        self._prompt_version = prompt_version
        self._logger = logger

    async def generate(
        self,
        context: BuiltContext,
        options: GenerateOptionsIn | None,
    ) -> GenerationResult:
        request_id = request_id_var.get()
        system = self._prompt_builder.build_system_prompt()
        user = self._prompt_builder.build_user_prompt(context)
        temperature = options.temperature if options else None
        max_tokens = options.maxTokens if options else None

        tracker = RetryTracker()
        response = await with_retries(
            lambda: self._provider.complete(
                system=system, user=user, temperature=temperature, max_tokens=max_tokens
            ),
            policy=self._retry_policy,
            logger=self._logger,
            request_id=request_id,
            tracker=tracker,
        )

        outcome = self._validator.parse(response.content)
        if outcome.recommendation is None:
            outcome = await self._repair(
                system, response, outcome.errors, temperature, max_tokens, request_id
            )

        if outcome.recommendation is None:
            raise RecommendationError(
                "LLM output failed validation after repair",
                cause=Exception("; ".join(outcome.errors)),
            )

        return GenerationResult(
            recommendation=outcome.recommendation,
            provider=self._provider.name,
            model=self._provider.model,
            retryCount=max(tracker.attempts - 1, 0),
            promptVersion=self._prompt_version,
        )

    async def _repair(
        self,
        system: str,
        response: ProviderResponse,
        errors: tuple[str, ...],
        temperature: float | None,
        max_tokens: int | None,
        request_id: str,
    ) -> ValidationOutcome:
        """Ask the provider once more to fix an invalid response."""
        self._logger.warning(
            "ai.generate.repair",
            extra={"requestId": request_id, "provider": self._provider.name},
        )
        repair_prompt = self._prompt_builder.build_repair_prompt(
            previous_output=response.content,
            errors=list(errors),
        )
        repaired = await self._provider.complete(
            system=system, user=repair_prompt, temperature=temperature, max_tokens=max_tokens
        )
        return self._validator.parse(repaired.content)
