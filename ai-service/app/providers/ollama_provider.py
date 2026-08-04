"""Ollama provider - a local OpenAI-compatible endpoint.

Uses the OpenAI-compatible API exposed by ``ollama`` on localhost so no
separate client is needed. ``supports_json_mode`` is disabled because the
local server's JSON-mode support varies by model.
"""

from __future__ import annotations

from app.providers.openai_provider import OpenAIProvider


class OllamaProvider(OpenAIProvider):
    name = "ollama"
    default_model = "llama3.2"
    default_base_url = "http://localhost:11434/v1"
    supports_json_mode = False
