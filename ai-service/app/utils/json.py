"""Safe JSON extraction helpers for LLM output.

LLMs rarely return clean JSON. ``extract_json_object`` tolerates fenced code
blocks, surrounding prose, and leading/trailing text so the validator only has
to deal with well-formed objects.
"""

from __future__ import annotations

import json
import re
from typing import Any

_JSON_FENCE_RE = re.compile(r"```(?:json)?\s*(.*?)\s*```", re.DOTALL)


def extract_json_object(text: str) -> str | None:
    """Extract the first JSON object found in ``text``, or None if absent."""
    stripped = text.strip()
    if stripped.startswith("{"):
        return stripped

    fence = _JSON_FENCE_RE.search(text)
    if fence is not None:
        return fence.group(1).strip()

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        return text[start : end + 1]

    return None


def safe_json_loads(text: str) -> Any:
    """Parse ``text`` as JSON, raising a ValueError with context on failure."""
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise ValueError(f"invalid JSON at line {exc.lineno} col {exc.colno}: {exc.msg}") from exc


__all__ = ["extract_json_object", "safe_json_loads"]
