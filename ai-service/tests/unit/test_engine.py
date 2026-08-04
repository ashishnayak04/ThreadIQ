from __future__ import annotations

import json
import logging
import os

import pytest
from app.context.schemas import BuiltContext, StyleProfileContext
from app.exceptions.errors import ProviderUnavailableError, RecommendationError
from app.prompts.builder import PromptBuilder
from app.prompts.templates import PromptRepository
from app.recommendation.engine import RecommendationEngine
from app.recommendation.validator import RecommendationValidator
from app.utils.retry import RetryPolicy

from tests.fakes.fake_provider import FakeProvider, sample_recommendation_payload

PROMPT_DIR = os.environ["PROMPT_DIR"]
logger = logging.getLogger("test.engine")
logger.addHandler(logging.NullHandler())


def _engine(provider: FakeProvider) -> RecommendationEngine:
    return RecommendationEngine(
        prompt_builder=PromptBuilder(PromptRepository(PROMPT_DIR)),
        provider=provider,
        validator=RecommendationValidator(),
        retry_policy=RetryPolicy(max_retries=2, base_delay=0.001, jitter=0.0),
        prompt_version="test",
        logger=logger,
    )


def _context() -> BuiltContext:
    return BuiltContext(
        sessionId="s1",
        sessionTitle="t",
        userMessage="What should I wear?",
        profile=StyleProfileContext(),
        conversationTurns=[],
        recentRecommendations=[],
    )


async def test_generate_success() -> None:
    provider = FakeProvider()
    result = await _engine(provider).generate(_context(), None)
    assert result.recommendation.type == "outfit"
    assert result.provider == "fake"
    assert result.model == "fake-model"
    assert result.retryCount == 0
    assert len(provider.calls) == 1


async def test_repair_recovers_from_bad_output() -> None:
    provider = FakeProvider(
        responses=["this is not json", json.dumps(sample_recommendation_payload())]
    )
    result = await _engine(provider).generate(_context(), None)
    assert result.recommendation is not None
    assert len(provider.calls) == 2


async def test_repair_failure_raises_recommendation_error() -> None:
    provider = FakeProvider(responses=["bad output", "still bad output"])
    with pytest.raises(RecommendationError):
        await _engine(provider).generate(_context(), None)
    assert len(provider.calls) == 2


async def test_transient_failure_is_retried() -> None:
    provider = FakeProvider(errors=[ProviderUnavailableError("down") for _ in range(2)])
    result = await _engine(provider).generate(_context(), None)
    assert result.retryCount == 2
    assert len(provider.calls) == 3


async def test_exhausted_transient_failure_raises() -> None:
    provider = FakeProvider(errors=[ProviderUnavailableError("down") for _ in range(5)])
    with pytest.raises(ProviderUnavailableError):
        await _engine(provider).generate(_context(), None)
    assert len(provider.calls) == 3


async def test_options_are_forwarded() -> None:
    provider = FakeProvider()
    from app.schemas import GenerateOptionsIn

    result = await _engine(provider).generate(_context(), GenerateOptionsIn(temperature=0.2))
    assert result.recommendation is not None
    assert provider.calls[0]["temperature"] == 0.2
