"""Inversion-of-control container.

Dependencies are declared with FastAPI's ``Depends`` so tests can swap any
collaborator through ``app.dependency_overrides``. Expensive, stateful pieces
(the provider + its circuit breaker, the prompt repository) are built once and
cached; cheap, stateless pieces are rebuilt per request.
"""

from __future__ import annotations

from functools import lru_cache

from fastapi import Depends

from app.config.logging import get_logger
from app.config.settings import Settings, get_settings
from app.context.builder import ContextBuilder
from app.memory.conversation_memory import ConversationMemory
from app.prompts.builder import PromptBuilder
from app.prompts.templates import PromptRepository
from app.providers.base import BaseProvider
from app.recommendation.engine import RecommendationEngine
from app.recommendation.formatter import ResponseFormatter
from app.recommendation.validator import RecommendationValidator
from app.services.provider_factory import build_provider
from app.services.recommendation_service import RecommendationService
from app.utils.retry import RetryPolicy


def get_conversation_memory(settings: Settings = Depends(get_settings)) -> ConversationMemory:
    return ConversationMemory(
        max_messages=settings.max_context_messages,
        max_chars=settings.max_context_chars,
    )


def get_context_builder(
    memory: ConversationMemory = Depends(get_conversation_memory),
    settings: Settings = Depends(get_settings),
) -> ContextBuilder:
    return ContextBuilder(
        memory,
        max_recommendation_history=settings.max_recommendation_history,
    )


@lru_cache(maxsize=1)
def _prompt_repository_singleton(settings: Settings) -> PromptRepository:
    return PromptRepository(settings.prompt_dir)


def get_prompt_repository(settings: Settings = Depends(get_settings)) -> PromptRepository:
    return _prompt_repository_singleton(settings)


def get_prompt_builder(
    repository: PromptRepository = Depends(get_prompt_repository),
) -> PromptBuilder:
    return PromptBuilder(repository)


@lru_cache(maxsize=1)
def _provider_singleton(settings: Settings) -> BaseProvider:
    return build_provider(settings)


def get_provider(settings: Settings = Depends(get_settings)) -> BaseProvider:
    return _provider_singleton(settings)


def get_validator() -> RecommendationValidator:
    return RecommendationValidator()


def get_recommendation_engine(
    provider: BaseProvider = Depends(get_provider),
    prompt_builder: PromptBuilder = Depends(get_prompt_builder),
    validator: RecommendationValidator = Depends(get_validator),
    settings: Settings = Depends(get_settings),
) -> RecommendationEngine:
    return RecommendationEngine(
        prompt_builder=prompt_builder,
        provider=provider,
        validator=validator,
        retry_policy=RetryPolicy(
            max_retries=settings.ai_max_retries,
            base_delay=settings.ai_retry_base_backoff_seconds,
        ),
        prompt_version=settings.prompt_version,
        logger=get_logger("engine"),
    )


def get_response_formatter() -> ResponseFormatter:
    return ResponseFormatter()


def get_recommendation_service(
    context_builder: ContextBuilder = Depends(get_context_builder),
    prompt_builder: PromptBuilder = Depends(get_prompt_builder),
    engine: RecommendationEngine = Depends(get_recommendation_engine),
    formatter: ResponseFormatter = Depends(get_response_formatter),
    settings: Settings = Depends(get_settings),
) -> RecommendationService:
    return RecommendationService(
        context_builder=context_builder,
        prompt_builder=prompt_builder,
        engine=engine,
        formatter=formatter,
        logger=get_logger("service"),
        prompt_version=settings.prompt_version,
    )
