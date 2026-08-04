"""Prompt template loading.

Prompts live outside Python in ``prompts/*.md`` so they can be authored,
versioned, and A/B tested without a code deploy. The repository validates that
every expected template exists and fails fast at startup if any are missing.
"""

from __future__ import annotations

from pathlib import Path

from app.exceptions.errors import PromptValidationError

PROMPT_FILES: tuple[str, ...] = (
    "system_prompt.md",
    "fashion_prompt.md",
    "recommendation_prompt.md",
    "repair_prompt.md",
)


class PromptRepository:
    """Loads and caches prompt templates from a directory on disk."""

    def __init__(self, prompt_dir: str) -> None:
        self._base = Path(prompt_dir)
        self._cache: dict[str, str] = {}
        self._load_all()

    def _load_all(self) -> None:
        missing = [name for name in PROMPT_FILES if not (self._base / name).is_file()]
        if missing:
            raise PromptValidationError(
                f"prompt files missing in {self._base}: {', '.join(missing)}"
            )
        for name in PROMPT_FILES:
            self._cache[name] = (self._base / name).read_text(encoding="utf-8")

    def get(self, name: str) -> str:
        try:
            return self._cache[name]
        except KeyError as exc:
            raise PromptValidationError(f"unknown prompt template {name!r}") from exc
