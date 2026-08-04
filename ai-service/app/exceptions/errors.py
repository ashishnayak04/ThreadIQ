"""Domain errors raised by the AI Engine.

Hierarchy:

    AIEngineError (base, 500)
    ├── AITimeoutError            (504) - upstream LLM did not answer in time
    ├── ProviderUnavailableError  (503) - upstream provider is down/unreachable
    ├── RateLimitError            (429) - upstream rate limited us
    ├── PromptValidationError     (422) - prompt template could not be rendered
    ├── ContextError              (422) - request context could not be built
    ├── RecommendationError       (502) - LLM output could not be validated
    └── ProviderConfigurationError(500) - provider misconfigured

Each error carries a stable machine-readable ``code`` and an HTTP ``status_code``
used by the error-handling middleware. Provider/library exceptions are always
chained via ``cause`` so full detail stays on the server side only.
"""

from __future__ import annotations


class AIEngineError(Exception):
    """Base class for all AI Engine domain errors."""

    code: str = "AI_ENGINE_ERROR"
    status_code: int = 500

    def __init__(self, message: str, *, cause: BaseException | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.cause = cause


class AITimeoutError(AIEngineError):
    """The upstream LLM provider did not respond within the configured timeout."""

    code = "AI_TIMEOUT"
    status_code = 504


class ProviderUnavailableError(AIEngineError):
    """The upstream LLM provider is unreachable or returned a server error."""

    code = "PROVIDER_UNAVAILABLE"
    status_code = 503


class RateLimitError(AIEngineError):
    """The upstream LLM provider rate limited this service."""

    code = "RATE_LIMIT"
    status_code = 429


class PromptValidationError(AIEngineError):
    """A prompt template is missing variables or contains unknown placeholders."""

    code = "PROMPT_VALIDATION_ERROR"
    status_code = 422


class ContextError(AIEngineError):
    """The incoming request could not be converted into a normalized context."""

    code = "CONTEXT_ERROR"
    status_code = 422


class RecommendationError(AIEngineError):
    """The LLM output could not be parsed into a valid recommendation."""

    code = "RECOMMENDATION_ERROR"
    status_code = 502


class ProviderConfigurationError(AIEngineError):
    """The configured provider cannot be constructed (missing key, bad URL)."""

    code = "PROVIDER_CONFIGURATION_ERROR"
    status_code = 500
