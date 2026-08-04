# ThreadIQ AI Service

Standalone AI engine for ThreadIQ: builds LLM-safe context from backend payloads,
renders strict prompt templates, generates fashion recommendations through pluggable
LLM providers, and returns a normalized envelope the Node backend can consume.

FastAPI, Python >= 3.12, Clean Architecture. No LLM calls are ever made in tests
(all providers are faked or mocked via `respx`).

## Endpoints

- `GET /health` - liveness/readiness, no auth required
- `POST /api/v1/ai/recommendations/generate` - generate a recommendation

The generate route accepts an optional `Authorization: Bearer <key>` matching
`AI_SERVICE_API_KEY`; requests without a key are served when the key is not configured.

## Wire contract

Request (mirrors `backend/src/ai/types.ts` `AiGenerateRequest`):

```json
{
  "message": "What should I wear to a beach dinner?",
  "context": {
    "sessionId": "...",
    "sessionTitle": "...",
    "styleProfile": {
      "gender": "female",
      "ageGroup": "25-34",
      "preferredStyles": ["minimalist"],
      "favoriteColors": ["beige"],
      "budget": "$100-200",
      "occasionPreferences": ["casual", "date night"],
      "bodyType": null
    },
    "recentMessages": [
      { "role": "user", "content": "..." },
      { "role": "assistant", "content": "..." }
    ]
  },
  "options": { "temperature": 0.7, "maxTokens": 2048 }
}
```

Response envelope:

```json
{
  "success": true,
  "data": {
    "content": "natural-language answer to the user",
    "structured": {
      "type": "outfit",
      "title": "short title",
      "summary": "2-3 sentence summary",
      "occasion": "the occasion",
      "budgetEstimate": "$120-180",
      "outfitItems": [
        {
          "name": "cream linen blazer",
          "category": "outerwear",
          "description": "one line on fabric/fit/styling",
          "suggestedColor": "ivory",
          "occasion": "casual dinner"
        }
      ]
    },
    "meta": {
      "provider": "openai",
      "model": "gpt-4o-mini",
      "promptVersion": "1.0.0",
      "latencyMs": 1234,
      "retryCount": 0,
      "confidence": 0.9,
      "type": "outfit",
      "tips": ["tuck in the linen shirt", "roll the sleeves once"],
      "alternates": [
        {
          "title": "Alternate look",
          "occasion": "beach dinner",
          "budgetEstimate": "$90-140",
          "reason": "lighter fabric for warm evenings",
          "items": []
        }
      ]
    }
  }
}
```

Errors use a uniform envelope: `{ "success": false, "error": { "code", "message", "requestId" } }`.

## Providers

`AI_PROVIDER` selects the backend: `openai` (default), `groq`, `gemini`, `claude`, `ollama`.
`groq` and `ollama` use the OpenAI-compatible protocol; `gemini` and `claude` call their
native HTTP APIs. Each provider is wrapped in a `CircuitBreakerProvider`; transient
failures are retried with exponential backoff + jitter, while circuit-open, validation,
and timeout errors propagate deterministically.

All provider configuration is validated at startup - a broken deploy fails to boot.

| Provider | Required env |
| --- | --- |
| openai / groq / gemini / claude | `AI_API_KEY` |
| ollama | `AI_BASE_URL` (e.g. `http://localhost:11434/v1`) |

## Getting started

```bash
cp .env.example .env      # then edit AI_PROVIDER / AI_API_KEY
python -m venv .venv
.venv\Scripts\activate    # PowerShell; on POSIX: source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8100
```

## Quality gates

```bash
ruff check app tests && ruff format --check app tests
mypy app
pytest -q
```
