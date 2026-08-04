"""Domain exceptions for the AI Engine.

Every provider-level failure is translated into one of these exceptions before
it can cross the service boundary. The HTTP layer never sees raw SDK errors,
and clients are never exposed to stack traces.
"""

from app.exceptions.errors import (
    AIEngineError,
    AITimeoutError,
    ContextError,
    PromptValidationError,
    ProviderConfigurationError,
    ProviderUnavailableError,
    RateLimitError,
    RecommendationError,
)

__all__ = [
    "AIEngineError",
    "AITimeoutError",
    "ContextError",
    "PromptValidationError",
    "ProviderConfigurationError",
    "ProviderUnavailableError",
    "RateLimitError",
    "RecommendationError",
]
