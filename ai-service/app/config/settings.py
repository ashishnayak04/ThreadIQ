"""Application settings with fail-fast validation.

Every value that controls the LLM provider (key, model, timeouts, retries,
temperature, max tokens) is validated when the ``Settings`` object is built.
An invalid configuration raises before the server starts, so a broken deploy
never boots and silently serves errors.
"""

from __future__ import annotations

from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

PROVIDER_OPENAI = "openai"
PROVIDER_GROQ = "groq"
PROVIDER_GEMINI = "gemini"
PROVIDER_CLAUDE = "claude"
PROVIDER_OLLAMA = "ollama"

SUPPORTED_PROVIDERS: frozenset[str] = frozenset(
    {PROVIDER_OPENAI, PROVIDER_GROQ, PROVIDER_GEMINI, PROVIDER_CLAUDE, PROVIDER_OLLAMA}
)
KEY_REQUIRING_PROVIDERS: frozenset[str] = frozenset(
    {PROVIDER_OPENAI, PROVIDER_GROQ, PROVIDER_GEMINI, PROVIDER_CLAUDE}
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
        frozen=True,
    )

    # Application
    app_name: str = "threadiq-ai"
    app_env: str = "development"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8100
    log_level: str = "info"
    prompt_dir: str = "prompts"
    prompt_version: str = "1.0.0"

    # LLM provider
    ai_provider: str = PROVIDER_OPENAI
    ai_model: str | None = None
    ai_api_key: str | None = None
    ai_base_url: str | None = None
    ai_timeout_seconds: float = 15.0
    ai_max_retries: int = 2
    ai_retry_base_backoff_seconds: float = 0.5
    ai_temperature: float = 0.7
    ai_max_tokens: int = 2048

    # Service-to-service authentication (optional)
    ai_service_api_key: str | None = None

    # Virtual try-on
    try_on_provider: str = "gradio_hf"
    try_on_provider_timeout_s: float = 90.0
    try_on_fake_delay_seconds: float = 0.2
    hf_token: str | None = None

    # Context / memory
    max_context_messages: int = 12
    max_context_chars: int = 4000
    max_recommendation_history: int = 3

    # CORS (optional; only the backend normally calls this service)
    cors_origins: str = ""

    # Circuit breaker
    circuit_breaker_failure_threshold: int = 3
    circuit_breaker_reset_timeout_seconds: float = 30.0
    circuit_breaker_success_threshold: int = 1

    @model_validator(mode="after")
    def _validate(self) -> Settings:
        if self.app_env == "production" and len(self.ai_service_api_key or "") < 32:
            raise ValueError("Production requires a random AI_SERVICE_API_KEY of at least 32 characters")
        if self.ai_provider not in SUPPORTED_PROVIDERS:
            raise ValueError(
                f"AI_PROVIDER must be one of {sorted(SUPPORTED_PROVIDERS)}, got {self.ai_provider!r}"
            )
        if self.ai_provider in KEY_REQUIRING_PROVIDERS and not self.ai_api_key:
            raise ValueError(f"AI_API_KEY is required for provider {self.ai_provider!r}")
        if not 0.0 <= self.ai_temperature <= 2.0:
            raise ValueError("AI_TEMPERATURE must be between 0.0 and 2.0")
        if self.ai_max_tokens <= 0:
            raise ValueError("AI_MAX_TOKENS must be positive")
        if self.ai_max_retries < 0:
            raise ValueError("AI_MAX_RETRIES must be >= 0")
        if self.ai_timeout_seconds <= 0:
            raise ValueError("AI_TIMEOUT_SECONDS must be positive")
        if self.circuit_breaker_failure_threshold <= 0:
            raise ValueError("CIRCUIT_BREAKER_FAILURE_THRESHOLD must be positive")
        if self.circuit_breaker_reset_timeout_seconds <= 0:
            raise ValueError("CIRCUIT_BREAKER_RESET_TIMEOUT_SECONDS must be positive")
        if self.max_context_messages <= 0:
            raise ValueError("MAX_CONTEXT_MESSAGES must be positive")
        if self.max_context_chars <= 0:
            raise ValueError("MAX_CONTEXT_CHARS must be positive")
        return self

    @property
    def provider(self) -> str:
        return self.ai_provider

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings singleton (validated at first call)."""
    return Settings()


__all__ = [
    "KEY_REQUIRING_PROVIDERS",
    "PROVIDER_CLAUDE",
    "PROVIDER_GEMINI",
    "PROVIDER_GROQ",
    "PROVIDER_OLLAMA",
    "PROVIDER_OPENAI",
    "SUPPORTED_PROVIDERS",
    "Settings",
    "get_settings",
]
