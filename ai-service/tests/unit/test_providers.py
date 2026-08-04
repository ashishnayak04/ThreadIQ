from __future__ import annotations

import httpx
import pytest
import respx
from app.exceptions.errors import AITimeoutError, ProviderUnavailableError, RateLimitError
from app.providers.base import ProviderConfig
from app.providers.claude_provider import ClaudeProvider
from app.providers.gemini_provider import GeminiProvider
from app.providers.openai_provider import OpenAIProvider

OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions"
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
)
CLAUDE_URL = "https://api.anthropic.com/v1/messages"


@respx.mock
async def test_openai_returns_content() -> None:
    respx.post(OPENAI_CHAT_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "id": "chatcmpl-1",
                "object": "chat.completion",
                "created": 1,
                "model": "gpt-4o-mini",
                "choices": [
                    {
                        "index": 0,
                        "message": {"role": "assistant", "content": '{"type":"outfit"}'},
                        "finish_reason": "stop",
                    }
                ],
                "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
            },
        )
    )
    provider = OpenAIProvider(ProviderConfig(api_key="k"))
    result = await provider.complete(system="s", user="u")
    assert result.content == '{"type":"outfit"}'
    assert result.usage is not None
    assert result.usage.total_tokens == 15


@respx.mock
async def test_openai_429_maps_to_rate_limit() -> None:
    respx.post(OPENAI_CHAT_URL).mock(return_value=httpx.Response(429, json={}))
    provider = OpenAIProvider(ProviderConfig(api_key="k"))
    with pytest.raises(RateLimitError):
        await provider.complete(system="s", user="u")


@respx.mock
async def test_openai_timeout_maps_to_ai_timeout() -> None:
    respx.post(OPENAI_CHAT_URL).mock(side_effect=httpx.ReadTimeout("slow"))
    provider = OpenAIProvider(ProviderConfig(api_key="k"))
    with pytest.raises(AITimeoutError):
        await provider.complete(system="s", user="u")


@respx.mock
async def test_openai_500_maps_to_unavailable() -> None:
    respx.post(OPENAI_CHAT_URL).mock(return_value=httpx.Response(500, json={}))
    provider = OpenAIProvider(ProviderConfig(api_key="k"))
    with pytest.raises(ProviderUnavailableError):
        await provider.complete(system="s", user="u")


@respx.mock
async def test_gemini_returns_content() -> None:
    respx.post(GEMINI_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "candidates": [
                    {
                        "content": {"parts": [{"text": '{"ok":true}'}]},
                        "finishReason": "STOP",
                    }
                ],
                "usageMetadata": {
                    "promptTokenCount": 4,
                    "candidatesTokenCount": 8,
                    "totalTokenCount": 12,
                },
            },
        )
    )
    provider = GeminiProvider(ProviderConfig(api_key="k"))
    result = await provider.complete(system="s", user="u")
    assert result.content == '{"ok":true}'
    assert result.usage is not None
    assert result.usage.total_tokens == 12


@respx.mock
async def test_gemini_429_maps_to_rate_limit() -> None:
    respx.post(GEMINI_URL).mock(return_value=httpx.Response(429, json={}))
    provider = GeminiProvider(ProviderConfig(api_key="k"))
    with pytest.raises(RateLimitError):
        await provider.complete(system="s", user="u")


@respx.mock
async def test_claude_returns_content() -> None:
    respx.post(CLAUDE_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "content": [{"type": "text", "text": '{"ok":true}'}],
                "usage": {"input_tokens": 3, "output_tokens": 7},
                "stop_reason": "end_turn",
            },
        )
    )
    provider = ClaudeProvider(ProviderConfig(api_key="k"))
    result = await provider.complete(system="s", user="u")
    assert result.content == '{"ok":true}'
    assert result.usage is not None
    assert result.usage.total_tokens == 10


@respx.mock
async def test_claude_timeout_maps_to_ai_timeout() -> None:
    respx.post(CLAUDE_URL).mock(side_effect=httpx.ReadTimeout("slow"))
    provider = ClaudeProvider(ProviderConfig(api_key="k"))
    with pytest.raises(AITimeoutError):
        await provider.complete(system="s", user="u")
